"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin";
import { cleanPostTitle } from "@/lib/post-title";
import { extractPdfText } from "@/lib/pdf-text";
import { mapPost } from "@/lib/posts";

const MAX_PDF_SIZE = 2.5 * 1024 * 1024;
const MAX_IMAGE_SIZE = 1.25 * 1024 * 1024;
const MAX_COMBINED_SIZE = 3.75 * 1024 * 1024;
const MAX_BATCH_SIZE = 8;
const ALLOWED_IMAGES = new Set(["image/jpeg", "image/png", "image/webp"]);

function safeSlug(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function cleanPdfText(value: string) {
  return value
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/^\s*CORDOVA PROPERTY MANAGEMENT\s*\|\s*BLOG DRAFT\s*$/gim, "")
    .replace(/^\s*Cordova Property Management\s*\|\s*[A-Z][a-z]+\s+\d{1,2},\s+\d{4}\s*\|\s*\d+\s*$/gim, "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function deriveTitle(content: string, metadataTitle: unknown, filename: string) {
  if (typeof metadataTitle === "string" && metadataTitle.trim().length > 4) return cleanPostTitle(metadataTitle);
  const lines = content.split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const bylineIndex = lines.findIndex((line) => /^By Cordova Property Management\b/i.test(line));
  const titleLines = bylineIndex > 0 ? lines.slice(0, bylineIndex) : lines.slice(0, 1);
  const title = titleLines.join(" ").trim();
  return cleanPostTitle(title || filename.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim());
}

function getPublishDate(value: FormDataEntryValue | null) {
  if (!value || typeof value !== "string") return new Date();
  const date = new Date(`${value}:00+04:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const adminEmail = process.env.SUPABASE_ADMIN_EMAIL?.trim().toLowerCase();

  if (!adminEmail) redirect("/admin/login?error=configuration");
  if (email !== adminEmail) redirect("/admin/login?error=credentials");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") redirect("/admin/login?error=unconfirmed");
    if (error.code === "invalid_credentials") redirect("/admin/login?error=credentials");
    redirect("/admin/login?error=connection");
  }
  redirect("/admin");
}

export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function publishPost(formData: FormData) {
  const { supabase, user } = await requireAdmin();

  const pdfs = formData.getAll("pdf").filter((file): file is File => file instanceof File && file.size > 0);
  const images = formData.getAll("image").filter((file): file is File => file instanceof File && file.size > 0);
  const publishDate = getPublishDate(formData.get("publishAt"));
  if (!publishDate) redirect("/admin/posts?error=invalid-date");
  if (!pdfs.length || !images.length) redirect("/admin/posts?error=missing-files");
  if (pdfs.length !== images.length) redirect("/admin/posts?error=file-count-mismatch");
  if (pdfs.length > MAX_BATCH_SIZE) redirect("/admin/posts?error=batch-too-large");
  if (pdfs.some((pdf) => pdf.type !== "application/pdf" || pdf.size > MAX_PDF_SIZE)) redirect("/admin/posts?error=invalid-pdf");
  if (images.some((image) => !ALLOWED_IMAGES.has(image.type) || image.size > MAX_IMAGE_SIZE)) redirect("/admin/posts?error=invalid-image");
  if (pdfs.some((pdf, index) => pdf.size + images[index].size > MAX_COMBINED_SIZE)) redirect("/admin/posts?error=files-too-large");

  const publishedSlugs: string[] = [];
  for (let index = 0; index < pdfs.length; index++) {
    const pdf = pdfs[index];
    const image = images[index];
    let content = "";
    try {
      content = cleanPdfText(await extractPdfText(new Uint8Array(await pdf.arrayBuffer())));
    } catch (error) {
      console.error(`Unable to process uploaded PDF ${pdf.name}:`, error);
      redirect(`/admin/posts?error=${publishedSlugs.length ? "batch-partial" : "pdf-processing-failed"}`);
    }
    if (content.length < 100) redirect(`/admin/posts?error=${publishedSlugs.length ? "batch-partial" : "empty-pdf"}`);

    const title = deriveTitle(content, undefined, pdf.name);
    const contentLines = content.split("\n");
    const bylineLineIndex = contentLines.findIndex((line) => /^\s*By Cordova Property Management\b/i.test(line));
    const articleContent = bylineLineIndex > 0
      ? contentLines.slice(bylineLineIndex).join("\n").trim()
      : content.toLowerCase().startsWith(title.toLowerCase())
        ? content.slice(title.length).replace(/^\s+/, "")
        : content;
    const timestamp = Date.now() + index;
    const baseSlug = safeSlug(title) || `article-${timestamp}`;
    const { data: existingSlug } = await supabase.from("posts").select("id").eq("slug", baseSlug).maybeSingle();
    const slug = existingSlug ? `${baseSlug}-${timestamp.toString().slice(-6)}` : baseSlug;
    const folder = `${user.id}/${slug}`;
    const imageExtension = image.name.split(".").pop()?.toLowerCase() || "jpg";
    const imagePath = `${folder}/featured.${imageExtension}`;
    const pdfPath = `${folder}/article.pdf`;
    const [imageUpload, pdfUpload] = await Promise.all([
      supabase.storage.from("blog-assets").upload(imagePath, image, { contentType: image.type }),
      supabase.storage.from("blog-assets").upload(pdfPath, pdf, { contentType: "application/pdf" })
    ]);
    if (imageUpload.error || pdfUpload.error) {
      const uploadedPaths = [!imageUpload.error ? imagePath : null, !pdfUpload.error ? pdfPath : null].filter((path): path is string => Boolean(path));
      if (uploadedPaths.length) await supabase.storage.from("blog-assets").remove(uploadedPaths);
      redirect(`/admin/posts?error=${publishedSlugs.length ? "batch-partial" : "upload-failed"}`);
    }
    const imageUrl = supabase.storage.from("blog-assets").getPublicUrl(imagePath).data.publicUrl;
    const pdfUrl = supabase.storage.from("blog-assets").getPublicUrl(pdfPath).data.publicUrl;
    const { error } = await supabase.from("posts").insert({
      author_id: user.id, slug, title,
      excerpt: articleContent.replace(/\s+/g, " ").trim().slice(0, 158),
      content: articleContent, image_url: imageUrl, pdf_url: pdfUrl,
      published: true, published_at: publishDate.toISOString()
    });
    if (error) {
      await supabase.storage.from("blog-assets").remove([imagePath, pdfPath]);
      redirect(`/admin/posts?error=${publishedSlugs.length ? "batch-partial" : "publish-failed"}`);
    }
    publishedSlugs.push(slug);
    // Invalidate each saved article even if a later item in the batch fails.
    revalidateTag("posts");
    revalidatePath("/blog", "layout");
    revalidatePath("/sitemap.xml");
    revalidatePath(`/blog/${slug}`);
  }
  revalidateTag("posts");
  revalidatePath("/blog");
  if (publishedSlugs.length > 1) redirect(`/admin/posts?success=${publishDate.getTime() > Date.now() ? "batch-scheduled" : "batch-published"}&count=${publishedSlugs.length}`);
  if (publishDate.getTime() > Date.now()) redirect("/admin/posts?success=scheduled");
  redirect(`/blog/${publishedSlugs[0]}`);
}

function storagePathFromPublicUrl(url: string) {
  try {
    const marker = "/storage/v1/object/public/blog-assets/";
    const pathname = new URL(url).pathname;
    const index = pathname.indexOf(marker);
    return index >= 0 ? decodeURIComponent(pathname.slice(index + marker.length)) : null;
  } catch {
    return null;
  }
}

export async function deletePost(formData: FormData) {
  const { supabase, user } = await requireAdmin();

  const id = String(formData.get("id") || "");
  if (!id) redirect("/admin/posts?error=delete-failed");

  const { data: post, error: lookupError } = await supabase
    .from("posts")
    .select("id,slug,image_url,pdf_url")
    .eq("id", id)
    .eq("author_id", user.id)
    .single();
  if (lookupError || !post) redirect("/admin/posts?error=delete-failed");

  const { error: deleteError } = await supabase.from("posts").delete().eq("id", id).eq("author_id", user.id);
  if (deleteError) redirect("/admin/posts?error=delete-failed");

  const assetPaths = [storagePathFromPublicUrl(post.image_url), storagePathFromPublicUrl(post.pdf_url)].filter(
    (path): path is string => Boolean(path)
  );
  if (assetPaths.length) {
    const { error: storageError } = await supabase.storage.from("blog-assets").remove(assetPaths);
    if (storageError) redirect("/admin/posts?error=delete-assets-failed");
  }

  revalidateTag("posts");
  revalidatePath("/blog");
  revalidatePath(`/blog/${post.slug}`);
  redirect("/admin/posts?success=deleted");
}

export async function updatePost(_state: { error: string }, formData: FormData): Promise<{ error: string }> {
  const { supabase, user } = await requireAdmin();
  const id = String(formData.get("id") || "");
  const { data: post, error: lookupError } = await supabase.from("posts").select("*").eq("id", id).eq("author_id", user.id).single();
  if (lookupError || !post) return { error: "This article could not be loaded. Return to the article list and try again." };
  if (post.updated_at !== formData.get("updatedAt")) return { error: "This article changed since you opened it. Reload the page before editing again." };
  const current = mapPost(post);
  const image = formData.get("image");
  const pdf = formData.get("pdf");
  const newImage = image instanceof File && image.size > 0 ? image : null;
  const newPdf = pdf instanceof File && pdf.size > 0 ? pdf : null;
  if (newImage && (!ALLOWED_IMAGES.has(newImage.type) || newImage.size > MAX_IMAGE_SIZE)) return { error: "Use a JPG, PNG or WebP image no larger than 1.25 MB." };
  if (newPdf && (newPdf.type !== "application/pdf" || newPdf.size > MAX_PDF_SIZE)) return { error: "Use a PDF no larger than 2.5 MB." };
  if ((newImage?.size || 0) + (newPdf?.size || 0) > MAX_COMBINED_SIZE) return { error: "The PDF and image must be no larger than 3.75 MB combined." };
  let title = String(formData.get("title") || "").trim();
  let content = String(formData.get("content") || "").trim();
  let excerpt = String(formData.get("excerpt") || "").trim();
  if (newPdf) {
    try {
      const extracted = cleanPdfText(await extractPdfText(new Uint8Array(await newPdf.arrayBuffer())));
      if (extracted.length < 100) return { error: "The PDF does not contain enough selectable text to create an article." };
      title = deriveTitle(extracted, undefined, newPdf.name);
      const lines = extracted.split("\n");
      const byline = lines.findIndex((line) => /^\s*By Cordova Property Management\b/i.test(line));
      content = byline > 0 ? lines.slice(byline).join("\n").trim() : extracted.toLowerCase().startsWith(title.toLowerCase()) ? extracted.slice(title.length).trimStart() : extracted;
      excerpt = content.replace(/\s+/g, " ").slice(0, 158);
    } catch {
      return { error: "The PDF could not be processed. Please use a text-based PDF and try again." };
    }
  }
  if (!title || title.length > 300 || !content || content.length > 200000 || excerpt.length > 500) return { error: "Enter a title (up to 300 characters), article text (up to 200,000 characters), and an excerpt of up to 500 characters." };
  const uploaded: string[] = [];
  let imageUrl = current.image;
  let pdfUrl = post.pdf_url;
  const folder = `${user.id}/${post.slug}/${crypto.randomUUID()}`;
  for (const [file, name] of [[newImage, "featured"], [newPdf, "article"]] as const) {
    if (!file) continue;
    const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${folder}/${name}.${extension}`;
    const { error } = await supabase.storage.from("blog-assets").upload(path, file, { contentType: file.type });
    if (error) {
      if (uploaded.length) await supabase.storage.from("blog-assets").remove(uploaded);
      return { error: "The replacement file could not be uploaded. Your article has not been changed." };
    }
    uploaded.push(path);
    const url = supabase.storage.from("blog-assets").getPublicUrl(path).data.publicUrl;
    if (name === "featured") imageUrl = url;
    else pdfUrl = url;
  }
  const { data: saved, error } = await supabase.from("posts").update({ title, content, excerpt, image_url: imageUrl, pdf_url: pdfUrl, updated_at: new Date().toISOString() })
    .eq("id", id).eq("author_id", user.id).eq("updated_at", post.updated_at).select("id").maybeSingle();
  if (error || !saved) {
    if (uploaded.length) await supabase.storage.from("blog-assets").remove(uploaded);
    return { error: "The article could not be saved or was changed in another window. Reload before trying again." };
  }
  revalidateTag("posts");
  revalidatePath("/admin");
  revalidatePath(`/admin/edit/${id}`);
  revalidatePath(`/admin/preview/${id}`);
  revalidatePath("/blog", "layout");
  revalidatePath(`/blog/${current.slug}`);
  revalidatePath("/sitemap.xml");
  redirect(`/admin/edit/${id}?saved=1`);
}
