import WebsitePage from "@/components/website-page";
export { generateMetadata, generateStaticParams } from "@/components/website-page";
export const revalidate = 3600;
export default function Page({ params }: { params: Promise<{ slug: string[] }> }) { return <WebsitePage params={params} />; }
