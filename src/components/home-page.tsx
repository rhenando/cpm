import type { PageContent } from "@/lib/page-model";
import { getPageOverride, getLayoutContent } from "@/lib/cms";
import Image from "next/image";
import Link from "@/components/app-link";
import { Building2, CheckCircle2, ClipboardCheck, Home, ShieldCheck, Wrench } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { LeadForm } from "@/components/lead-form";
import { docHref } from "@/data/site";
import { getPublishedPosts } from "@/lib/posts";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const page = await getPageOverride("home");
  return pageMetadata({ title: page?.title || "Property Management Dubai", description: page?.description || "Expert property management in Dubai for landlords, tenants and premium homes, including leasing, inspections, maintenance and tenant care.", path: "/", image: page?.image || undefined });
}

export const revalidate = 3600;

export default async function HomePage({ preview }: { preview?: PageContent }) {
  const fields = await getLayoutContent("home", preview);
  const services = [fields.service_1, fields.service_2, fields.service_3, fields.service_4, fields.service_5, fields.service_6, fields.service_7, fields.service_8];

  const posts = await getPublishedPosts();
  return (
    <>
      <section className="relative min-h-[560px] overflow-hidden bg-[#191c33] text-white sm:min-h-[620px] md:min-h-[720px]">
        <Image src={fields.field_1} alt={fields.field_2} fill priority fetchPriority="high" decoding="sync" unoptimized sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[#080914]/65" />
        <div className="container relative flex min-h-[560px] items-center py-12 sm:min-h-[620px] sm:py-16 md:min-h-[720px] md:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-normal uppercase tracking-[0.1em] text-[#f1f0f3]">{fields.field_3}</p>
            <h1 className="mt-5 text-balance text-3xl font-black uppercase leading-[0.98] text-white min-[380px]:text-4xl sm:text-5xl md:text-7xl">
              {fields.field_4}</h1>
            <div className="brand-rule my-7" />
            <p className="max-w-xl text-base font-light leading-8 tracking-[0.005em] text-white/86 sm:text-lg">
              {fields.field_5}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href={fields.field_6} variant="light">
                {fields.field_7}</ButtonLink>
              <ButtonLink
                href={fields.field_8}
                variant="lightOutline"
              >
                {fields.field_9}</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="eyebrow">{fields.field_10}</p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-[#191c33] sm:text-4xl md:text-5xl">
              {fields.field_11}</h2>
            <div className="mt-6 max-w-2xl space-y-4 leading-8 text-[#242424]">
              <p>
                {fields.field_12}</p>
              <p>
                {fields.field_13}</p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, title: fields.field_14 },
                { icon: ClipboardCheck, title: fields.field_15 },
                { icon: Wrench, title: fields.field_16 },
                { icon: Building2, title: fields.field_17 }
              ].map(({ icon: Icon, title }) => (
                <div key={title} className="group border-l border-[#afabb9] bg-[#f7f8f9]/70 p-6 transition hover:border-[#e1ab39] hover:bg-white">
                  <Icon className="text-[#555069] transition group-hover:text-[#e1ab39]" size={24} strokeWidth={1.5} aria-hidden />
                  <h3 className="mt-5 text-base font-semibold text-[#191c33]">{title}</h3>
                </div>
              ))}
            </div>
          </div>
          <aside className="relative border border-[#d5d2db] bg-[#f1f0f3] p-7 shadow-[0_24px_70px_rgba(25,28,51,0.09)] sm:p-9">
            <div className="brand-gradient absolute left-0 top-0 h-1 w-full" />
            <p className="text-center text-xs font-medium uppercase tracking-[0.12em] text-[#191c33]">
              {fields.field_18}</p>
            <div className="mt-6">
              <LeadForm />
            </div>
          </aside>
        </div>
      </section>

      <section className="section bg-[#f1f0f3]">
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <Image
            src={fields.field_19}
            alt={fields.field_20}
            width={960}
            height={641}
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="aspect-[4/3] object-cover shadow-[0_28px_70px_rgba(25,28,51,0.14)]"
          />
          <div>
            <p className="eyebrow">{fields.field_21}</p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-[#191c33] sm:text-4xl">
              {fields.field_22}</h2>
            <div className="mt-6 space-y-4 leading-8 text-[#242424]">
              <p>
                {fields.field_23}</p>
              <p>
                {fields.field_24}</p>
              <p>{fields.field_25}</p>
            </div>
            <ButtonLink href={fields.field_26} className="mt-8">
                {fields.field_27}</ButtonLink>
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">{fields.field_28}</p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-[#191c33] sm:text-4xl">
              {fields.field_29}</h2>
            <div className="mt-6 space-y-4 leading-8 text-[#242424]">
              <p>
                {fields.field_30}</p>
              <p>
                {fields.field_31}</p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {services.map((service) => (
                <div key={service} className="flex items-start gap-3 text-sm font-semibold text-[#191c33]">
                  <CheckCircle2 className="mt-0.5 shrink-0 text-[#bd8f13]" size={18} aria-hidden />
                  {service}
                </div>
              ))}
            </div>
            <ButtonLink href={fields.field_32} className="mt-8">
              {fields.field_33}</ButtonLink>
          </div>
          <Image
            src={fields.field_34}
            alt={fields.field_35}
            width={900}
            height={620}
            className="aspect-[4/3] object-cover shadow-[0_28px_70px_rgba(25,28,51,0.14)]"
          />
        </div>
      </section>

      <section className="section bg-white">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow">{fields.field_36}</p>
            <h2 className="mt-4 text-4xl font-extrabold text-[#191c33]">
              {fields.field_37}</h2>
          </div>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {[
              {
                name: fields.field_38,
                image:
                  fields.field_39,
                quote:
                  fields.field_40,
                paragraphs: [
                  fields.field_41,
                  fields.field_42,
                  fields.field_43,
                  fields.field_44
                ]
              },
              {
                name: fields.field_45,
                image:
                  fields.field_46,
                intro: fields.field_47,
                quote:
                  fields.field_48,
                closing: fields.field_49
              },
              {
                name: fields.field_50,
                image:
                  fields.field_51,
                quote:
                  fields.field_52
              },
              {
                name: fields.field_53,
                image:
                  fields.field_54,
                quote:
                  fields.field_55,
                paragraphs: [
                  fields.field_56,
                  fields.field_57
                ]
              }
            ].map((testimonial) => (
              <figure
                key={testimonial.name}
                className="luxury-card relative overflow-hidden p-7"
              >
                <div className="brand-gradient absolute left-0 top-0 h-1 w-full" />
                {testimonial.image ? (
                  <Image
                    src={testimonial.image}
                    alt={`Dubai property associated with ${testimonial.name}'s client experience`}
                    width={420}
                    height={240}
                    className="mb-7 aspect-[16/9] w-full object-cover grayscale-[12%] transition duration-500 hover:grayscale-0"
                  />
                ) : (
                  <Home className="text-[#bd8f13]" size={26} aria-hidden />
                )}
                <figcaption className="font-extrabold text-[#191c33]">{testimonial.name}</figcaption>
                {testimonial.intro ? (
                  <p className="mt-4 italic leading-7 text-[#242424]">{testimonial.intro}</p>
                ) : null}
                <blockquote className="mt-5 leading-7 text-[#242424]">
                  {testimonial.quote}
                </blockquote>
                {testimonial.paragraphs?.map((paragraph) => (
                  <p key={paragraph.slice(0, 28)} className="mt-4 leading-7 text-[#242424]">
                    {paragraph}
                  </p>
                ))}
                {testimonial.closing ? (
                  <p className="mt-5 font-extrabold leading-7 text-[#242424]">
                    {testimonial.closing}
                  </p>
                ) : null}
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-[#f1f0f3]">
        <div className="container">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">{fields.field_58}</p>
              <h2 className="mt-4 text-3xl font-extrabold text-[#191c33] sm:text-4xl">{fields.field_59}</h2>
            </div>
            <ButtonLink href={fields.field_60} variant="ghost">
              {fields.field_61}</ButtonLink>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {posts.slice(0, 3).map((post) => (
              <Link key={post.id} href={docHref(post)} className="luxury-card group p-7">
                <p className="text-xs font-extrabold uppercase tracking-wide text-[#805d0a]">{fields.field_62}</p>
                <h3 className="mt-4 text-lg font-semibold leading-snug text-[#191c33] transition group-hover:text-[#555069]">{post.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#242424]">{post.excerpt}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
