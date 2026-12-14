import { ArchiveView } from '@/components/ArchiveView';

export const revalidate = 3600;
export const dynamicParams = true;

// The first few pages are prerendered at build; a page that appears later (every 250 articles)
// renders on first request and is then held in the cache, so the site maintains itself.
export async function generateStaticParams() {
  return [2, 3, 4, 5, 6, 7, 8].map((p) => ({ page: String(p) }));
}

export async function generateMetadata({ params }) {
  const { page } = await params;
  const n = Number(page) || 2;
  return { title: `كل المقالات - صفحة ${n}`, alternates: { canonical: `/archive/${n}` } };
}

export default async function Page({ params }) {
  const { page } = await params;
  const n = Math.max(2, Number(page) || 2);
  return <ArchiveView page={n} />;
}
