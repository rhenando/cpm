import { getTeam, getProperties } from "@/lib/cms";
import type { TeamMember } from "@/data/team";
import { getLayoutContent } from "@/lib/cms";
import { asDocument, type PageContent } from "@/lib/page-model";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/app-link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Check, Clock3, KeyRound, Mail, MapPin, Phone, ShieldCheck, Wrench } from "lucide-react";
import { ButtonLink } from "@/components/button-link";
import { DocContent } from "@/components/doc-content";
import { JsonLd } from "@/components/json-ld";
import { LeadForm } from "@/components/lead-form";
import { docHref, docs, getDocBySlug, pages } from "@/data/site";
import type { SiteSettings } from "@/data/site-settings";
import { getPageOverride, getSiteSettings } from "@/lib/cms";
import { absoluteUrl, breadcrumbJsonLd, makeMetaDescription, pageMetadata, SITE_URL } from "@/lib/seo";

type Props = {
  params: Promise<{ slug: string[] }>;
  preview?: PageContent;
};

const metadataOverrides: Record<string, { title: string; description: string }> = {
  "property-management": {
    title: "Dubai Property Management Services & Fees",
    description: "End-to-end Dubai property management for owners, including tenant screening, leasing, inspections, maintenance, rent collection and reporting."
  },
  "properties-for-rent-dubai": {
    title: "Properties for Rent in Dubai",
    description: "Explore professionally managed Dubai rental residences and register your requirements with Cordova for suitable upcoming property opportunities."
  },
  contact: {
    title: "Contact Cordova Property Management",
    description: "Contact Cordova's Dubai team about property management, leasing, inspections, tenant support or an upcoming property requirement."
  },
  "cleaning-services": {
    title: "Professional Cleaning Services Dubai",
    description: "Professional cleaning coordination for Dubai apartments, villas, offices and managed properties, with dependable scheduling and quality oversight."
  },
  "about-cordova-property-management": {
    title: "About Cordova Property Management Dubai",
    description: "Meet Cordova's Dubai property management team and learn about our personal approach to protecting properties, supporting owners and caring for tenants."
  }
};

export function generateStaticParams() {
  return pages
    .filter((page) => page.slug && !["blog", "blog-old", "blog-list"].includes(page.slug))
    .map((page) => ({ slug: page.slug.split("/") }));
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { slug } = await params;
  const path = slug.join("/");
  const team = await getTeam();
  const member = team.find((item) => item.href === `/${path}`);
  if (member) {
    const override = await getPageOverride(path);
    return pageMetadata({
      title: override?.title || `${member.name} — ${member.role}`,
      description: override?.description || `${member.name}, ${member.role} at Cordova Property Management in Dubai.`,
      path: `/${path}`,
      image: override?.image || member.image
    });
  }
  const source = getDocBySlug(path);
  const override = await getPageOverride(path);
  const doc = source ? { ...source, ...override } : override ? asDocument(override) : undefined;
  if (!doc) return {};
  const preferredMetadata = metadataOverrides[path];
  return pageMetadata({
    title: override?.title || preferredMetadata?.title || doc.title,
    description: override?.description || preferredMetadata?.description || doc.description,
    path: `/${path}`,
    image: doc.image || undefined
  });
}

export default async function StaticPage({ params, preview }: Props) {
  const { slug } = await params;
  const path = slug.join("/");
  if (path === "home") notFound();
  const source = getDocBySlug(path);
  const team = await getTeam();
  const member = team.find((item) => item.href === `/${path}`);
  if (member) {
    return (
      <>
        <JsonLd data={[
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Our team", path: "/about-cordova-property-management#team" }, { name: member.name, path: member.href }]),
          {
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            "@id": absoluteUrl(member.href),
            url: absoluteUrl(member.href),
            name: member.name,
            mainEntity: {
              "@type": "Person",
              name: member.name,
              jobTitle: member.role,
              image: absoluteUrl(member.image),
              worksFor: { "@id": `${SITE_URL}/#organization` }
            }
          }
        ]} />
        <TeamProfilePage member={member} doc={preview ? asDocument(preview) : await getPageOverride(path).then(override => override ? asDocument(override) : source)} />
      </>
    );
  }
  const override = preview || await getPageOverride(path);
  const doc = source ? { ...source, ...override } : override ? asDocument(override) : undefined;
  if (!doc || doc.type === "post") notFound();

  const schemas: Array<Record<string, unknown>> = [
    breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: doc.title, path: `/${path}` }]),
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": absoluteUrl(`/${path}`),
      url: absoluteUrl(`/${path}`),
      name: doc.title,
      description: makeMetaDescription(doc.description, `Learn more about ${doc.title} from Cordova Property Management in Dubai.`),
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` }
    }
  ];
  if (["property-management", "cleaning-services", "holiday-homes", "snagging-inspection"].includes(path)) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "Service",
      "@id": `${absoluteUrl(`/${path}`)}#service`,
      name: doc.title,
      description: makeMetaDescription(doc.description, `Professional ${doc.title.toLowerCase()} support from Cordova Property Management in Dubai.`),
      url: absoluteUrl(`/${path}`),
      provider: { "@id": `${SITE_URL}/#organization` },
      areaServed: { "@type": "City", name: "Dubai" }
    });
  }

  if (path === "properties-for-rent-dubai") {
    const featuredProperties = await getProperties();
    schemas.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Recently managed Dubai residences",
      itemListElement: featuredProperties.map((property, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: property.title,
        url: absoluteUrl(`/${property.slug}`)
      }))
    });
    return <><JsonLd data={schemas} /><PropertiesPage preview={preview} /></>;
  }

  if (path === "contact") {
    const settings = await getSiteSettings();
    schemas.push({ "@context": "https://schema.org", "@type": "ContactPage", "@id": absoluteUrl("/contact"), url: absoluteUrl("/contact"), about: { "@id": `${SITE_URL}/#organization` } });
    return <><JsonLd data={schemas} /><ContactPage settings={settings} preview={preview} /></>;
  }

  if (path === "about-cordova-property-management") {
    schemas.push({ "@context": "https://schema.org", "@type": "AboutPage", "@id": absoluteUrl(`/${path}`), url: absoluteUrl(`/${path}`), about: { "@id": `${SITE_URL}/#organization` } });
    return <><JsonLd data={schemas} /><AboutPage preview={preview} /></>;
  }

  if (path === "property-management") {
    return <><JsonLd data={schemas} /><PropertyManagementPage preview={preview} /></>;
  }

  const related = getRelatedDocs(path);

  return (
    <article>
      <JsonLd data={schemas} />
      <section className="relative overflow-hidden bg-[#191c33] py-20 text-white md:py-28">
        {doc.image ? <Image src={doc.image} alt="" fill sizes="100vw" className="object-cover opacity-25" /> : null}
        <div className="container relative max-w-4xl">
          <p className="eyebrow">Cordova Property Management</p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-4xl md:text-6xl">{doc.title}</h1>
          <p className="mt-5 max-w-2xl text-white/75">{makeMetaDescription(doc.description, `Learn more about ${doc.title} from Cordova Property Management in Dubai.`)}</p>
        </div>
      </section>
      <section className="section bg-white">
        <div className="container grid gap-12 lg:grid-cols-[1fr_340px]">
          <DocContent content={doc.content} />
          <aside className="h-fit rounded-lg bg-[#f1f0f3] p-6">
            <h2 className="text-xl font-extrabold text-[#191c33]">Talk to Cordova</h2>
            <p className="mt-3 text-sm leading-6 text-[#242424]">
              Share your property goals and a Cordova agent will respond.
            </p>
            <div className="mt-5">
              <LeadForm compact />
            </div>
          </aside>
        </div>
      </section>
      <section className="section bg-[#f1f0f3]">
        <div className="container">
          <p className="eyebrow">Explore more</p>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {related.map((item) => (
              <ButtonLink key={item.id} href={docHref(item)} variant="ghost" className="justify-between">
                {item.title}
              </ButtonLink>
            ))}
          </div>
        </div>
      </section>
    </article>
  );
}

const relatedByPage: Record<string, string[]> = {
  "cleaning-services": ["property-management", "holiday-homes", "contact"],
  "holiday-homes": ["cleaning-services", "property-management", "contact"],
  "snagging-inspection": ["property-management", "properties-for-rent-dubai", "contact"],
  "privacy-policy": ["terms-of-service", "about-cordova-property-management", "contact"],
  "terms-of-service": ["privacy-policy", "about-cordova-property-management", "contact"],
  "dubai-real-estate-resources": ["property-management", "blog", "contact"]
};

function getRelatedDocs(path: string) {
  const propertySlugs = ["sky-view-the-address", "clayton-residency-business-bay", "the-creek-palace-creek-harbour", "mayfair-tower-business-bay"];
  const slugs = relatedByPage[path]
    || (propertySlugs.includes(path) ? ["properties-for-rent-dubai", "property-management", "contact"] : ["property-management", "about-cordova-property-management", "contact"]);
  return slugs.map((slug) => getDocBySlug(slug)).filter((item): item is NonNullable<typeof item> => Boolean(item));
}

async function PropertyManagementPage({ preview }: { preview?: PageContent }) {
  const fields = await getLayoutContent("property-management", preview);

const managementServices = [
  {
    icon: KeyRound,
    number: "01",
    title: fields.field_1,
    copy: fields.field_2
  },
  {
    icon: Wrench,
    number: "02",
    title: fields.field_3,
    copy: fields.field_4
  },
  {
    icon: ShieldCheck,
    number: "03",
    title: fields.field_5,
    copy: fields.field_6
  }
];

const managementBenefits = [
  fields.field_7,
  fields.field_8,
  fields.field_9,
  fields.field_10,
  fields.field_11,
  fields.field_12
];

const whyCordova = [
  [fields.field_13, fields.field_14],
  [fields.field_15, fields.field_16],
  [fields.field_17, fields.field_18],
  [fields.field_19, fields.field_20],
  [fields.field_21, fields.field_22],
  [fields.field_23, fields.field_24],
  [fields.field_25, fields.field_26],
] as const;

const basicPackage = [
  fields.field_27, fields.field_28, fields.field_29, fields.field_30,
  fields.field_31, fields.field_32, fields.field_33,
  fields.field_34, fields.field_35
];

const premiumPackage = [
  fields.field_36, fields.field_37, fields.field_38, fields.field_39, fields.field_40,
  fields.field_41, fields.field_42, fields.field_43, fields.field_44,
  fields.field_45, fields.field_46,
  fields.field_47, fields.field_48,
  fields.field_49, fields.field_50,
  fields.field_51, fields.field_52,
  fields.field_53, fields.field_54, fields.field_55
];


  return (
    <main className="overflow-hidden bg-white">
      <section className="relative min-h-[600px] bg-[#191c33] text-white md:min-h-[780px]">
        <Image
          src={fields.field_56}
          alt={fields.field_57}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(12,14,30,.96)_0%,rgba(25,28,51,.84)_43%,rgba(25,28,51,.18)_78%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#191c33]/90 via-transparent to-[#191c33]/25" />
        <div className="container relative flex min-h-[600px] items-center py-14 md:min-h-[780px] md:py-20">
          <div className="max-w-3xl pt-4 md:pt-8">
            <div className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-[0.28em] text-[#d2ad4b]">
              <span className="h-px w-12 bg-[#d2ad4b]" />
              {fields.field_58}</div>
            <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.03] sm:mt-7 sm:text-6xl md:text-7xl lg:text-[5.35rem]">
              {fields.field_59}<span className="block font-serif font-normal italic text-[#d2ad4b]">{fields.field_60}</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/75 md:mt-8 md:text-lg md:leading-8">
              {fields.field_61}</p>
            <div className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:gap-4">
              <ButtonLink href={fields.field_62} variant="light" className="min-w-52">{fields.field_63}</ButtonLink>
              <ButtonLink href={fields.field_64} variant="lightOutline">
                {fields.field_65}</ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="relative bg-[#f7f5f0] py-14 md:py-28">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-[#eadfca]/60 to-transparent" />
        <div className="container relative grid items-center gap-10 lg:grid-cols-[.92fr_1.08fr] lg:gap-24">
          <div>
            <p className="eyebrow">{fields.field_66}</p>
            <h2 className="mt-5 text-balance text-4xl font-extrabold leading-[1.08] text-[#191c33] sm:text-5xl">
              {fields.field_67}<span className="font-serif font-normal italic text-[#bd8f13]">{fields.field_68}</span>
            </h2>
            <div className="mt-7 h-px w-28 bg-[#bd8f13]" />
            <p className="mt-7 text-base leading-8 text-[#242424]/75">
              {fields.field_69}</p>
            <p className="mt-5 text-base leading-8 text-[#242424]/75">
              {fields.field_70}</p>
            <ButtonLink href={fields.field_71} variant="ghost" className="mt-9">{fields.field_72}</ButtonLink>
          </div>
          <div className="relative pl-4 sm:pl-10">
            <div className="absolute bottom-0 left-0 right-10 top-10 border border-[#bd8f13]/55" />
            <div className="relative aspect-[4/3] overflow-hidden shadow-[0_28px_70px_rgba(25,28,51,.22)]">
              <Image
                src={fields.field_73}
                alt={fields.field_74}
                fill
                sizes="(max-width: 1024px) 90vw, 600px"
                className="object-cover transition duration-700 hover:scale-[1.025]"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#191c33]/20 via-transparent to-[#bd8f13]/10" />
            </div>
          </div>
        </div>
      </section>

      <section className="relative bg-white py-14 md:py-28">
        <div className="container">
          <div className="grid gap-9 lg:grid-cols-[.72fr_1.28fr] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:h-fit">
              <p className="eyebrow">{fields.field_75}</p>
              <h2 className="mt-5 text-balance text-4xl font-extrabold leading-[1.08] text-[#191c33] sm:text-5xl">
                {fields.field_76}<span className="font-serif font-normal italic text-[#bd8f13]">{fields.field_77}</span>
              </h2>
              <p className="mt-6 leading-8 text-[#242424]/70">{fields.field_78}</p>
              <div className="mt-7 grid gap-3 sm:mt-9">
                <ButtonLink href={fields.field_79}>{fields.field_80}</ButtonLink>
                <ButtonLink href={fields.field_81} variant="ghost">{fields.field_82}</ButtonLink>
                <ButtonLink href={fields.field_83} variant="ghost">{fields.field_84}</ButtonLink>
              </div>
            </div>
            <div className="grid gap-x-10 sm:grid-cols-2">
              {whyCordova.map(([title, copy], index) => (
                <article key={title} className={`border-t border-[#d3d3d3] py-5 sm:py-7 ${index === whyCordova.length - 1 ? "sm:col-span-2" : ""}`}>
                  <div className="flex items-baseline gap-4">
                    <span className="font-serif text-sm italic text-[#bd8f13]">{String(index + 1).padStart(2, "0")}</span>
                    <h3 className="text-lg font-extrabold text-[#191c33]">{title}</h3>
                  </div>
                  <p className="mt-4 pl-9 text-sm leading-7 text-[#242424]/70">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#f7f5f0] py-14 md:py-28">
        <div className="container grid items-center gap-9 lg:grid-cols-[.82fr_1.18fr] lg:gap-20">
          <div>
            <p className="eyebrow">{fields.field_85}</p>
            <h2 className="mt-5 text-4xl font-extrabold leading-tight text-[#191c33] sm:text-5xl">{fields.field_86}</h2>
            <p className="mt-6 leading-8 text-[#242424]/70">{fields.field_87}</p>
            <p className="mt-7 font-serif text-xl italic text-[#191c33]">{fields.field_88}</p>
          </div>
          <div className="relative overflow-hidden border border-[#bd8f13]/30 bg-[#191c33] p-2 shadow-[0_25px_65px_rgba(25,28,51,.22)] sm:p-3">
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              <iframe
                className="absolute inset-0 h-full w-full"
                src={fields.field_89}
                title="Expert Property Management Dubai | Cordova PM"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="relative bg-[#191c33] py-14 text-white md:py-28">
        <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_80%_20%,#bd8f13_0,transparent_28%)]" />
        <div className="container relative">
          <div className="max-w-3xl">
            <p className="eyebrow">{fields.field_90}</p>
            <h2 className="mt-5 text-balance text-4xl font-extrabold leading-tight sm:text-5xl">{fields.field_91}</h2>
            <p className="mt-5 max-w-2xl leading-8 text-white/65">{fields.field_92}</p>
          </div>
          <div className="mt-9 grid gap-px overflow-hidden border border-white/10 bg-white/10 md:mt-14 lg:grid-cols-3">
            {managementServices.map(({ icon: Icon, number, title, copy }) => (
              <article key={title} className="group relative bg-[#191c33] p-6 transition duration-300 hover:bg-[#20243f] sm:p-10">
                <span className="font-serif text-5xl italic text-[#bd8f13]/20">{number}</span>
                <Icon className="mt-5 text-[#d2ad4b] sm:mt-8" size={30} strokeWidth={1.5} aria-hidden />
                <h3 className="mt-4 text-xl font-extrabold leading-snug sm:mt-6">{title}</h3>
                <p className="mt-4 leading-7 text-white/60">{copy}</p>
                <div className="mt-5 h-px w-12 bg-[#bd8f13] transition-all duration-300 group-hover:w-24 sm:mt-8" />
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="packages" className="relative overflow-hidden border-y border-[#bd8f13]/40 bg-[#191c33] py-14 text-white md:py-28">
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full border border-[#bd8f13]/15" />
        <div className="absolute -right-20 -top-20 h-[320px] w-[320px] rounded-full border border-[#bd8f13]/10" />
        <div className="absolute bottom-0 left-0 h-px w-full bg-gradient-to-r from-transparent via-[#bd8f13] to-transparent" />
        <div className="container relative">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-7 flex items-center justify-center gap-4">
              <span className="h-px w-12 bg-[#bd8f13]" />
              <span className="h-2 w-2 rotate-45 border border-[#bd8f13]" />
              <span className="h-px w-12 bg-[#bd8f13]" />
            </div>
            <h2 className="text-4xl font-extrabold sm:text-5xl">{fields.field_93}</h2>
          </div>
          <div className="mx-auto mt-9 grid max-w-[1160px] items-start gap-7 md:mt-14 lg:grid-cols-2">
            {[
              { name: fields.field_94, rate: "5%", minimum: "Minimum Fee AED 5,000 +5% VAT", items: basicPackage },
              { name: fields.field_95, rate: "7%", minimum: "Minimum Fee AED 7,000 +5% VAT", items: premiumPackage }
            ].map((pkg) => (
              <article key={pkg.name} className="relative overflow-hidden border border-[#bd8f13] bg-white text-[#191c33] shadow-[0_28px_70px_rgba(0,0,0,.28)] transition duration-300 hover:-translate-y-1">
                <header className="relative grid min-h-[220px] place-items-center overflow-hidden bg-[#34332f] px-6 py-9 text-center text-white sm:min-h-[265px] sm:py-12">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(189,143,19,.22),transparent_45%)]" />
                  <div className="relative">
                    <h3 className="text-2xl font-extrabold">{pkg.name}</h3>
                    <p className="mt-5 font-serif text-5xl italic text-[#e1c376]">{pkg.rate}</p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[.15em] text-white/75">{fields.field_96}</p>
                    <p className="mt-5 text-xs text-white/75">{pkg.minimum}</p>
                  </div>
                </header>
                <div className="border-t-2 border-[#bd8f13] p-6 sm:p-10">
                  <ul className="grid gap-3">
                    {pkg.items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-6 text-[#242424]/80">
                        <Check className="mt-1 shrink-0 text-[#bd8f13]" size={15} strokeWidth={3} aria-hidden />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink href={fields.field_97} className="mt-7 w-full sm:mt-9 sm:w-full">{fields.field_98}</ButtonLink>
                </div>
              </article>
            ))}
          </div>
          <div className="mx-auto mt-10 flex max-w-[1160px] flex-col items-center justify-between gap-6 border border-[#bd8f13]/35 bg-white/5 px-7 py-7 backdrop-blur-sm sm:flex-row sm:px-9">
            <p className="max-w-2xl font-serif text-lg italic leading-7 text-white/80">{fields.field_99}</p>
            <ButtonLink href={fields.field_100} variant="lightOutline">{fields.field_101}</ButtonLink>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 md:py-28">
        <div className="container grid items-center gap-10 lg:grid-cols-2 lg:gap-24">
          <div className="relative min-h-[340px] overflow-hidden bg-[#f1f0f3] shadow-[0_25px_60px_rgba(25,28,51,.15)] sm:min-h-[420px] lg:min-h-[520px]">
            <Image
              src={fields.field_102}
              alt={fields.field_103}
              fill
              sizes="(max-width: 1024px) 90vw, 580px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#191c33]/65 via-transparent to-transparent" />
          </div>
          <div>
            <p className="eyebrow">{fields.field_104}</p>
            <h2 className="mt-5 text-4xl font-extrabold leading-tight text-[#191c33] sm:text-5xl">{fields.field_105}</h2>
            <p className="mt-6 leading-8 text-[#242424]/70">{fields.field_106}</p>
            <div className="mt-9 grid gap-5 sm:grid-cols-2">
              {managementBenefits.map((benefit) => (
                <div key={benefit} className="flex items-start gap-3 border-b border-[#d3d3d3] pb-5 text-sm font-bold text-[#191c33]">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#bd8f13]/50 text-[#bd8f13]">
                    <Check size={14} strokeWidth={3} aria-hidden />
                  </span>
                  <span className="pt-1">{benefit}</span>
                </div>
              ))}
            </div>
            <p className="mt-9 border-l-2 border-[#bd8f13] pl-5 font-serif text-xl italic leading-8 text-[#191c33]/80">{fields.field_107}</p>
          </div>
        </div>
      </section>

      <section id="consultation" className="bg-[#f1f0f3] px-3 py-10 sm:px-6 sm:py-16 md:py-24">
        <div className="relative mx-auto max-w-[1320px] overflow-hidden bg-[#191c33] text-white shadow-[0_30px_80px_rgba(25,28,51,.2)]">
          <div className="absolute right-0 top-0 h-72 w-72 translate-x-1/3 -translate-y-1/3 rounded-full border border-[#bd8f13]/20" />
          <div className="grid lg:grid-cols-[.82fr_1.18fr]">
            <div className="relative p-7 sm:min-h-[440px] sm:p-12 lg:p-16">
              <p className="eyebrow">{fields.field_108}</p>
              <h2 className="mt-5 text-balance text-4xl font-extrabold leading-tight sm:text-5xl">{fields.field_109}</h2>
              <p className="mt-6 max-w-md leading-8 text-white/65">{fields.field_110}</p>
              <div className="mt-7 h-px w-full bg-gradient-to-r from-[#bd8f13] to-transparent sm:mt-10" />
              <p className="mt-6 text-sm font-bold uppercase tracking-[.18em] text-[#d2ad4b] sm:mt-8">{fields.field_111}</p>
            </div>
            <div className="relative bg-[#f7f5f0] p-6 text-[#191c33] sm:p-10 lg:p-14">
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#bd8f13]">{fields.field_112}</p>
              <div className="mt-7"><LeadForm /></div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}


async function TeamProfilePage({ member, doc }: { member: TeamMember; doc?: (typeof docs)[number] }) {
  const settings = await getSiteSettings();
  const team = await getTeam();
  const nextMember = team[(team.findIndex(item => item.href === member.href) + 1) % team.length];
  const memberPhone = settings.phone;
  const memberEmail = settings.email;
  const memberOffice = settings.address;

  return (
    <main className="member-profile">
      <section className="profile-hero">
        <div className="container">
          <Link href="/about-cordova-property-management#team" className="profile-back"><span aria-hidden>&larr;</span> Our people</Link>
          <div className="profile-hero-grid">
            <div className="profile-intro">
              <p className="profile-label">Cordova Property Management</p>
              <h1>{member.name}</h1>
              <p className="profile-role">{member.role}</p>
              <div className="profile-rule" />
              {member.summary ? <p className="profile-summary">{member.summary}</p> : <p className="profile-summary">A personal approach to property management.<br />Part of the people behind Cordova.</p>}
              <a href="#biography" className="profile-text-link">Read biography <span aria-hidden>&darr;</span></a>
            </div>
            <figure className="profile-portrait">
              <div className="profile-portrait-image">
                <Image src={member.image} alt={`${member.name}, ${member.role}`} fill priority className="object-cover object-top" sizes="(max-width: 767px) calc(100vw - 48px), (max-width: 1280px) 46vw, 560px" />
              </div>
              <figcaption><span>Cordova Property Management</span><span>Dubai, UAE</span></figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section id="biography" className="profile-biography">
        <div className="container profile-body-grid">
          <aside className="profile-section-label">
            <span className="profile-label">Get to know</span><h2>{member.name.split(" ")[0]}</h2><span className="profile-section-line" />
            <address className="profile-member-contact">
              <a href={`tel:${memberPhone.replace(/[^+\d]/g, "")}`}><Phone size={16} aria-hidden /><span><small>Phone</small>{memberPhone}</span></a>
              <a href={`mailto:${memberEmail}`}><Mail size={16} aria-hidden /><span><small>Email</small>{memberEmail}</span></a>
              <div><MapPin size={16} aria-hidden /><span><small>Office</small>{memberOffice}</span></div>
            </address>
          </aside>
          <article className="profile-copy">
            {doc ? <AuthoritativeProfileContent content={doc.content} name={member.name} role={member.role} /> : <FallbackProfileContent member={member} />}
          </article>
        </div>
      </section>

      <section className="profile-connect">
        <div className="container profile-connect-grid">
          <div>
            <p className="profile-label">A conversation starts here</p>
            <h2>Your property.<br /><em>Our personal attention.</em></h2>
            <p className="profile-connect-description">Connect with our Dubai team to discuss your property and what matters most to you.</p>
            <Link href="/contact" className="profile-contact-button">Let&apos;s talk <ArrowUpRight size={20} aria-hidden /></Link>
          </div>
          <address className="profile-contact-details">
            <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}><Phone size={18} aria-hidden /><span><small>Call our office</small>{settings.phone}</span><ArrowUpRight size={16} aria-hidden /></a>
            <a href={`mailto:${settings.email}`}><Mail size={18} aria-hidden /><span><small>Email us</small>{settings.email}</span><ArrowUpRight size={16} aria-hidden /></a>
            <div><MapPin size={18} aria-hidden /><span><small>Visit us</small>{settings.address}</span></div>
          </address>
        </div>
      </section>

      <nav className="profile-next container" aria-label="Team profiles">
        <Link href="/about-cordova-property-management#team" className="profile-text-link">Meet the whole team <ArrowUpRight size={17} aria-hidden /></Link>
        <Link href={nextMember.href} className="profile-next-person">
          <div className="profile-next-image"><Image src={nextMember.image} alt="" fill sizes="72px" className="object-cover object-top" /></div>
          <div><span className="profile-label">Meet next</span><p>{nextMember.name}</p><small>{nextMember.role}</small></div>
          <ArrowUpRight size={25} aria-hidden />
        </Link>
      </nav>
    </main>
  );
}

function AuthoritativeProfileContent({ content, name, role }: { content: string; name: string; role: string }) {
  const lines = content.replace(/\r/g, "").split("\n").map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  // Imported profiles include contact labels and values between biography sections.
  // Contact information is presented separately in the dedicated contact section.
  const isContactLabel = (line: string) => /^(Phone|Email|Office)$/i.test(line);
  const biographyLines = lines.filter((line, index) =>
    !isContactLabel(line) &&
    !(index > 0 && isContactLabel(lines[index - 1])) &&
    !/^Contact(?:\s|$)/i.test(line)
  );
  return (
    <div className="mt-7">
      {biographyLines.map((line, index) => {
        if ((index === 0 && /cabezas|adao|mendoza|galang/i.test(line)) || line === name || line === role) return null;
        if (/^(About(?:\s|$)|Core Strengths$)/i.test(line)) return <h2 key={`${index}-${line}`} className="mt-10 border-l-4 border-[#bd8f13] pl-5 text-2xl font-extrabold text-[#191c33] first:mt-0 sm:text-3xl">{line}</h2>;
        const isStrength = /^[A-Za-z &/]+:/.test(line);
        return isStrength
          ? <div key={`${index}-${line}`} className="mt-4 border border-[#d8ccb3] bg-[#faf8f3] p-5 text-sm leading-7 text-[#242424]/80 shadow-[0_8px_20px_rgba(25,28,51,.04)]"><span className="font-extrabold text-[#191c33]">{line.split(":")[0]}:</span>{line.slice(line.indexOf(":") + 1)}</div>
          : <p key={`${index}-${line}`} className="mt-4 text-base leading-8 text-[#242424]/75 sm:text-lg sm:leading-9">{line}</p>;
      })}
    </div>
  );
}

function FallbackProfileContent({ member }: { member: TeamMember }) {
  return (
    <div className="mt-7">
      <h2 className="text-3xl font-extrabold text-[#191c33]">About {member.name.split(" ")[0]}</h2>
      {member.summary ? <p className="mt-6 text-lg leading-9 text-[#242424]/75">{member.summary}</p> : <p className="mt-6 text-lg leading-9 text-[#242424]/75">{member.name} is part of the Cordova Property Management team, serving as {member.role}. Connect with our team to discuss your property requirements.</p>}
      {member.strengths.length ? <><h2 className="mt-10 border-l-4 border-[#bd8f13] pl-5 text-2xl font-extrabold text-[#191c33]">Core Strengths</h2><div className="mt-6 grid gap-4 sm:grid-cols-2">{member.strengths.map((strength) => <div key={strength} className="border border-[#d8ccb3] bg-[#faf8f3] p-5 font-bold text-[#191c33]">{strength}</div>)}</div></> : null}
    </div>
  );
}

async function AboutPage({ preview }: { preview?: PageContent }) {
  const team = await getTeam();
  const fields = await getLayoutContent("about-cordova-property-management", preview);

  return (
    <main className="overflow-hidden bg-white">
      <section className="relative min-h-[560px] bg-[#191c33] text-white sm:min-h-[680px] md:min-h-[760px]">
        <Image
          src={fields.field_1}
          alt={fields.field_2}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#191c33] via-[#191c33]/85 to-[#191c33]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#191c33] via-transparent to-transparent" />
        <div className="container relative flex min-h-[560px] items-center py-16 sm:min-h-[680px] sm:py-24 md:min-h-[760px]">
          <div className="max-w-3xl">
            <div className="mb-8 flex items-center gap-4 text-xs font-extrabold uppercase tracking-[0.28em] text-[#bd8f13]">
              <span className="h-px w-12 bg-[#bd8f13]" />
              {fields.field_3}</div>
            <h1 className="text-balance text-4xl font-extrabold leading-[1.05] sm:text-6xl md:text-7xl lg:text-[5.5rem]">
              {fields.field_4}<span className="block font-light italic text-[#bd8f13]">{fields.field_5}</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-8 text-white/75 md:text-lg">
              {fields.field_6}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink href={fields.field_7} variant="light">{fields.field_8}</ButtonLink>
              <ButtonLink href={fields.field_9} variant="lightOutline">
                {fields.field_10}</ButtonLink>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 right-0 hidden w-[38%] border-l border-[#bd8f13]/40 bg-[#191c33]/90 px-10 py-7 backdrop-blur-sm lg:block">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#bd8f13]">{fields.field_11}</p>
          <p className="mt-2 text-sm text-white/65">{fields.field_12}</p>
        </div>
      </section>

      <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden bg-[#f7f8f9] py-14 lg:h-[100svh] lg:min-h-[700px] lg:py-10">
        <div className="absolute -left-40 -top-40 -z-10 h-[520px] w-[520px] rounded-full bg-[#bd8f13]/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 -z-10 h-64 w-1/2 bg-gradient-to-tl from-[#e9dfcd]/80 to-transparent" />
        <div className="container grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
          <div className="relative max-w-xl">
            <div className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-[0.26em] text-[#bd8f13]">
              <span className="h-px w-12 bg-[#bd8f13]" />
              {fields.field_13}</div>
            <h2 className="mt-6 text-4xl font-extrabold leading-[1] text-[#191c33] sm:text-6xl md:text-7xl">
              {fields.field_14}<span className="ml-3 font-serif font-normal italic text-[#bd8f13] sm:ml-4">{fields.field_15}</span>
            </h2>
            <div className="mt-7 h-px w-full bg-gradient-to-r from-[#bd8f13] via-[#bd8f13]/25 to-transparent" />
            <p className="mt-7 text-base leading-7 text-[#191c33]/85 xl:text-[1.05rem] xl:leading-8">
              {fields.field_16}</p>
            <p className="mt-5 text-base leading-7 text-[#242424]/75 xl:text-[1.05rem] xl:leading-8">
              {fields.field_17}</p>
            <ButtonLink href={fields.field_18} className="mt-8 min-w-52 shadow-lg shadow-[#bd8f13]/20">
              {fields.field_19}</ButtonLink>
          </div>

          <div className="relative mx-auto h-[52svh] min-h-[390px] w-full max-w-[650px] lg:h-[68svh] lg:max-h-[660px]" aria-label="Cordova managed properties">
            <div className="absolute left-0 top-0 h-px w-2/3 bg-gradient-to-r from-[#bd8f13] to-transparent" />
            <div className="absolute bottom-0 right-0 h-px w-2/3 bg-gradient-to-l from-[#bd8f13] to-transparent" />
            {/* Size sources for the tall object-cover crop, which enlarges landscape images to fill the panel height. */}
            <div className="grid h-full grid-cols-4 gap-2.5 sm:gap-4">
              <div className="group relative my-12 overflow-hidden bg-[#d8d1c3] shadow-xl shadow-[#191c33]/15 sm:my-16">
                <Image
                  src={fields.field_20}
                  alt={fields.field_21}
                  fill
                  sizes="500px"
                  quality={90}
                  className="object-cover transition duration-700 group-hover:scale-[1.035]"
                />
              </div>
              <div className="group relative mb-20 overflow-hidden bg-[#d8d1c3] shadow-xl shadow-[#191c33]/15 sm:mb-24">
                <Image
                  src={fields.field_22}
                  alt={fields.field_23}
                  fill
                  sizes="1200px"
                  quality={90}
                  className="object-cover transition duration-700 group-hover:scale-[1.035]"
                />
              </div>
              <div className="group relative mt-20 overflow-hidden bg-[#d8d1c3] shadow-xl shadow-[#191c33]/15 sm:mt-24">
                <Image
                  src={fields.field_24}
                  alt={fields.field_25}
                  fill
                  sizes="660px"
                  quality={90}
                  className="object-cover transition duration-700 group-hover:scale-[1.05]"
                />
              </div>
              <div className="group relative my-8 overflow-hidden bg-[#d8d1c3] shadow-xl shadow-[#191c33]/15 sm:my-12">
                <Image
                  src={fields.field_26}
                  alt={fields.field_27}
                  fill
                  sizes="1000px"
                  quality={90}
                  className="object-cover transition duration-700 group-hover:scale-[1.05]"
                />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#191c33]/5 via-transparent to-[#bd8f13]/5" />
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-white py-20 md:py-28">
        <div className="absolute left-0 top-0 h-full w-1 bg-[#bd8f13]" />
        <div className="container space-y-20 md:space-y-28">
          <article className="grid items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-24">
            <div className="relative order-2 pb-8 pl-5 sm:pl-8 lg:order-1">
              <div className="absolute bottom-0 left-0 right-8 top-8 border border-[#bd8f13]/55" />
              <div className="relative aspect-[4/3] overflow-hidden bg-[#f1f0f3] shadow-[0_28px_70px_rgba(25,28,51,0.2)]">
                <Image
                  src={fields.field_28}
                  alt={fields.field_29}
                  fill
                  sizes="(max-width: 1024px) 90vw, 520px"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-[#191c33]/20 via-transparent to-[#bd8f13]/10" />
              </div>
            </div>
            <div className="relative order-1 lg:order-2">
              <span className="absolute -left-1 top-1 font-serif text-5xl italic text-[#bd8f13]/20">{fields.field_30}</span>
              <div className="relative pl-14 sm:pl-20">
                <h2 className="text-3xl font-extrabold text-[#191c33] sm:text-4xl">{fields.field_31}</h2>
                <p className="mt-5 max-w-xl leading-7 text-[#242424]/75">
                  {fields.field_32}</p>
              </div>
            </div>
          </article>

          <article className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-24">
            <div className="relative">
              <span className="absolute -left-1 top-1 font-serif text-5xl italic text-[#bd8f13]/20">{fields.field_33}</span>
              <div className="relative pl-14 sm:pl-20">
                <h2 className="text-3xl font-extrabold leading-tight text-[#191c33] sm:text-4xl">
                  {fields.field_34}</h2>
                <p className="mt-5 max-w-xl leading-7 text-[#242424]/75">
                  {fields.field_35}</p>
              </div>
              <ButtonLink href={fields.field_36} className="ml-14 mt-8 min-w-44 sm:ml-20">{fields.field_37}</ButtonLink>
            </div>
            <div className="relative pb-8 pl-5 sm:pl-8">
              <div className="absolute bottom-0 left-0 right-8 top-8 border border-[#bd8f13]/55" />
              <div className="relative aspect-[4/3] overflow-hidden bg-[#f1f0f3] shadow-[0_28px_70px_rgba(25,28,51,0.2)]">
                <Image
                  src={fields.field_38}
                  alt={fields.field_39}
                  fill
                  sizes="(max-width: 1024px) 90vw, 520px"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-[#191c33]/20 via-transparent to-[#bd8f13]/10" />
              </div>
            </div>
          </article>
        </div>
      </section>

      <section id="team" className="section scroll-mt-28 bg-[radial-gradient(circle_at_top,#ffffff_0%,#f3ede1_55%,#e9dfcd_100%)]">
        <div className="container">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="eyebrow">{fields.field_40}</p>
              <h2 className="mt-5 text-4xl font-extrabold text-[#191c33] sm:text-5xl">{fields.field_41}</h2>
            </div>
            <p className="max-w-md leading-7 text-[#242424]/70">
              {fields.field_42}</p>
          </div>
          <div className="mx-auto mt-14 grid max-w-[1000px] gap-[30px] sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member) => {
              const card = (
                <article className="group relative h-full overflow-hidden rounded-xl border border-[#c5a76c] bg-[#191c33] text-left shadow-[0_14px_34px_rgba(25,28,51,0.22),0_0_0_4px_rgba(197,167,108,0.08)] transition duration-300 hover:-translate-y-[7px] hover:border-[#dfc58f] hover:shadow-[0_24px_52px_rgba(25,28,51,0.32),0_0_0_5px_rgba(197,167,108,0.14)]">
                  <div className="relative h-[340px] overflow-hidden bg-[#d8d1c3] sm:h-[400px]">
                    <Image
                      src={member.image}
                      alt={member.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 333px"
                      className="object-cover transition duration-500 group-hover:saturate-[1.06] group-hover:contrast-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent from-[58%] to-[rgba(25,28,51,0.52)]" />
                  </div>
                  <div className="min-h-[116px] bg-[linear-gradient(145deg,#242844_0%,#191c33_100%)] px-[22px] pb-6 pt-[22px]">
                    <div className="mb-[15px] h-[3px] w-[46px] bg-gradient-to-r from-[#e2c98f] to-[#9f7d3d]" />
                    <h3 className="font-serif text-[1.28rem] font-medium leading-[1.3] tracking-[0.015em] text-[#fffaf0]">
                      {member.name}
                    </h3>
                    <p className="mt-1.5 text-[0.76rem] font-semibold uppercase leading-[1.5] tracking-[0.09em] text-[#d7bd87]">
                      {member.role}
                    </p>
                  </div>
                </article>
              );

              return member.href ? (
                <a key={member.name} href={member.href} className="block h-full">
                  {card}
                </a>
              ) : (
                <div key={member.name} className="h-full">{card}</div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#f1f0f3] py-20 md:py-28">
        <div className="container relative overflow-hidden bg-[#191c33] px-6 py-16 text-center text-white shadow-2xl shadow-[#191c33]/15 md:px-16 md:py-20">
          <div className="absolute left-0 top-0 h-px w-full bg-gradient-to-r from-transparent via-[#bd8f13] to-transparent" />
          <h2 className="mx-auto max-w-3xl text-balance text-4xl font-extrabold leading-tight sm:text-5xl">
            {fields.field_43}</h2>
          <p className="mx-auto mt-6 max-w-xl leading-8 text-white/65">
            {fields.field_44}</p>
          <ButtonLink href={fields.field_45} variant="light" className="mt-9 min-w-44">{fields.field_46}</ButtonLink>
        </div>
      </section>

      <section className="bg-white px-4 pb-4 sm:px-6 sm:pb-6">
        <div className="relative mx-auto min-h-[470px] max-w-[1400px] overflow-hidden bg-[#191c33] text-white">
          <Image
            src={fields.field_47}
            alt={fields.field_48}
            fill
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-[#191c33]/75" />
          <div className="container relative grid min-h-[470px] items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16">
            <div className="lg:pl-8">
              <div className="max-w-lg border-b border-l border-[#bd8f13] px-6 pb-5 pt-1 sm:px-8">
                <h2 className="text-xl font-extrabold leading-snug sm:text-2xl">
                  {fields.field_49}</h2>
              </div>
            </div>

            <form
              action="/contact"
              method="get"
              className="mx-auto grid w-full max-w-lg gap-5 bg-[#191c33] p-6 shadow-2xl shadow-black/25 sm:p-8"
            >
              <label className="sr-only" htmlFor="brochure-name">{fields.field_50}</label>
              <input
                id="brochure-name"
                name="name"
                type="text"
                required
                placeholder="Full Name"
                className="min-h-12 w-full rounded-sm border border-white/20 bg-white/90 px-4 text-sm text-[#191c33] outline-none transition placeholder:text-[#191c33] focus:border-[#bd8f13] focus:ring-4 focus:ring-[#bd8f13]/15"
              />
              <label className="sr-only" htmlFor="brochure-email">{fields.field_51}</label>
              <input
                id="brochure-email"
                name="email"
                type="email"
                required
                placeholder="Email Address"
                className="min-h-12 w-full rounded-sm border border-white/20 bg-white/90 px-4 text-sm text-[#191c33] outline-none transition placeholder:text-[#191c33] focus:border-[#bd8f13] focus:ring-4 focus:ring-[#bd8f13]/15"
              />
              <button
                type="submit"
                className="brand-button-on-dark mt-1 inline-flex min-h-12 items-center justify-center rounded-[10px] border-2 px-6 text-sm font-black uppercase tracking-[0.1em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e1ab39]"
              >
                {fields.field_52}</button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}

async function PropertiesPage({ preview }: { preview?: PageContent }) {
  const featuredProperties = await getProperties();
  const fields = await getLayoutContent("properties-for-rent-dubai", preview);

  return (
    <main className="overflow-hidden bg-white">
      <section className="relative min-h-[570px] bg-[#191c33] text-white sm:min-h-[650px]">
        <Image
          src={fields.field_1}
          alt={fields.field_2}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(14,16,34,.94),rgba(25,28,51,.78)_48%,rgba(25,28,51,.3))]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#191c33]/80 via-transparent to-[#191c33]/20" />
        <div className="container relative flex min-h-[570px] items-center py-14 sm:min-h-[650px] sm:py-20">
          <div className="max-w-3xl">
            <div className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-[.28em] text-[#d2ad4b]">
              <span className="h-px w-12 bg-[#d2ad4b]" />
              {fields.field_3}</div>
            <h1 className="mt-6 text-balance text-4xl font-extrabold leading-[1.05] sm:text-6xl md:text-7xl">
              {fields.field_4}<span className="block font-serif font-normal italic text-[#d2ad4b]">{fields.field_5}</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/75 sm:text-lg">
              {fields.field_6}</p>
            <ButtonLink href={fields.field_7} variant="light" className="mt-9 min-w-48">{fields.field_8}</ButtonLink>
          </div>
        </div>
      </section>

      <section className="relative bg-[#f7f5f0] py-14 md:py-24">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-[#eadfca]/60 to-transparent" />
        <div className="container relative">
          <div className="mx-auto max-w-4xl border border-[#bd8f13]/35 bg-white px-6 py-12 text-center shadow-[0_24px_60px_rgba(25,28,51,.12)] sm:px-12 md:py-16">
            <KeyRound className="mx-auto text-[#bd8f13]" size={32} strokeWidth={1.5} aria-hidden />
            <p className="eyebrow mt-6">{fields.field_9}</p>
            <h2 className="mx-auto mt-4 max-w-2xl text-balance text-3xl font-extrabold leading-tight text-[#191c33] sm:text-5xl">
              {fields.field_10}</h2>
            <p className="mx-auto mt-6 max-w-xl leading-8 text-[#242424]/70">
              {fields.field_11}</p>
            <ButtonLink href={fields.field_12} className="mt-8 min-w-52">{fields.field_13}</ButtonLink>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 md:py-24">
        <div className="container">
          <p className="eyebrow">{fields.field_14}</p>
          <h2 className="mt-4 text-3xl font-extrabold text-[#191c33] sm:text-5xl">{fields.field_15}</h2>
          <p className="mt-5 max-w-2xl leading-8 text-[#242424]/70">{fields.field_16}</p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {featuredProperties.map((property) => (
              <Link key={property.slug} href={`/${property.slug}`} className="group overflow-hidden border border-[#d5d2db] bg-white transition hover:border-[#bd8f13] hover:shadow-xl hover:shadow-[#191c33]/10">
                <div className="relative aspect-[16/10] overflow-hidden bg-[#f1f0f3]">
                  <Image src={property.image} alt={property.imageAlt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover transition duration-500 group-hover:scale-[1.025]" />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-extrabold text-[#191c33]">{property.title}</h3>
                  <p className="mt-2 text-sm font-semibold text-[#bd8f13]">{property.location}</p>
                  <p className="mt-4 text-sm leading-7 text-[#242424]/70">{property.summary}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

async function ContactPage({ settings, preview }: { settings: SiteSettings; preview?: PageContent }) {
  const fields = await getLayoutContent("contact", preview);

  return (
    <main className="overflow-hidden bg-[#f7f8f9]">
      <section className="relative isolate min-h-[500px] overflow-hidden bg-[#191c33] text-white sm:min-h-[580px]">
        <Image
          src={fields.field_1}
          alt={fields.field_2}
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-center"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#191c33] via-[#191c33]/88 to-[#191c33]/30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#191c33]/80 via-transparent to-[#191c33]/20" />
        <div className="container flex min-h-[500px] items-center py-14 sm:min-h-[580px] sm:py-20">
          <div className="max-w-3xl">
            <div className="flex items-center gap-4 text-xs font-extrabold uppercase tracking-[0.28em] text-[#bd8f13]">
              <span className="h-px w-12 bg-[#bd8f13]" />
              {fields.field_3}</div>
            <h1 className="mt-7 text-balance text-4xl font-extrabold leading-[1.05] sm:text-6xl md:text-7xl">
              {fields.field_4}<span className="block font-serif font-normal italic text-[#bd8f13]">{fields.field_5}</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-white/72 md:text-lg">
              {fields.field_6}</p>
          </div>
        </div>
      </section>

      <section className="relative py-20 md:py-28">
        <div className="absolute -right-40 top-0 h-96 w-96 rounded-full bg-[#bd8f13]/8 blur-3xl" />
        <div className="container relative grid items-start gap-12 lg:grid-cols-[0.84fr_1.16fr] lg:gap-20">
          <div className="lg:pt-5">
            <p className="eyebrow">{fields.field_7}</p>
            <h2 className="mt-5 max-w-md text-4xl font-extrabold leading-tight text-[#191c33] sm:text-5xl">
              {fields.field_8}</h2>
            <p className="mt-6 max-w-lg text-base leading-8 text-[#242424]/70">
              {fields.field_9}</p>

            <div className="mt-10 divide-y divide-[#d3d3d3] border-y border-[#d3d3d3]">
              <div className="group flex gap-5 py-6">
                <Phone className="mt-1 shrink-0 text-[#bd8f13]" size={21} strokeWidth={1.6} aria-hidden />
                <div>
                  <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.2em] text-[#191c33]/50">{fields.field_10}</p>
                  <a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`} className="mt-2 block font-semibold text-[#191c33] transition group-hover:text-[#bd8f13]">{settings.phone}</a>
                  {settings.secondaryPhone ? <a href={`tel:${settings.secondaryPhone.replace(/[^+\d]/g, "")}`} className="mt-1 block font-semibold text-[#191c33] transition group-hover:text-[#bd8f13]">{settings.secondaryPhone}</a> : null}
                </div>
              </div>
              <a href={`mailto:${settings.email}`} className="group flex gap-5 py-6">
                <Mail className="mt-1 shrink-0 text-[#bd8f13]" size={21} strokeWidth={1.6} aria-hidden />
                <div>
                  <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.2em] text-[#191c33]/50">{fields.field_11}</p>
                  <p className="mt-2 break-all font-semibold text-[#191c33] transition group-hover:text-[#bd8f13]">{settings.email}</p>
                </div>
              </a>
              <div className="flex gap-5 py-6">
                <MapPin className="mt-1 shrink-0 text-[#bd8f13]" size={21} strokeWidth={1.6} aria-hidden />
                <div>
                  <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.2em] text-[#191c33]/50">{fields.field_12}</p>
                  <p className="mt-2 max-w-sm text-sm leading-7 text-[#242424]/75">{settings.address}</p>
                </div>
              </div>
              <div className="flex gap-5 py-6">
                <Clock3 className="mt-1 shrink-0 text-[#bd8f13]" size={21} strokeWidth={1.6} aria-hidden />
                <div>
                  <p className="text-[0.68rem] font-extrabold uppercase tracking-[0.2em] text-[#191c33]/50">{fields.field_13}</p>
                  <p className="mt-2 text-sm leading-7 text-[#242424]/75">{fields.field_14}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="contact-form relative border-t-2 border-[#bd8f13] bg-white p-7 shadow-[0_28px_80px_rgba(25,28,51,0.13)] sm:p-10 lg:p-12">
            <div className="absolute right-0 top-0 h-24 w-24 border-b border-l border-[#bd8f13]/20" />
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#bd8f13]">{fields.field_15}</p>
            <h2 className="mt-4 font-serif text-3xl font-medium text-[#191c33] sm:text-4xl">{fields.field_16}</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-[#242424]/65">{fields.field_17}</p>
            <div className="mt-8">
              <LeadForm />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#191c33] py-10 text-white">
        <div className="container flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-[#bd8f13]">{fields.field_18}</p>
            <p className="mt-2 text-sm text-white/60">{fields.field_19}</p>
          </div>
          <a href={fields.field_20} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-3 text-sm font-bold">
            {fields.field_21}<ArrowUpRight size={18} className="text-[#bd8f13] transition group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden />
          </a>
        </div>
      </section>
    </main>
  );
}
