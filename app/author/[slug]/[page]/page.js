import { AuthorView } from '@/components/AuthorView';

export const revalidate = 21600;
export const dynamicParams = true;

export async function generateMetadata({ params }) {
  const { slug, page } = await params;
  const s = decodeURIComponent(slug); const n = Math.max(2, Number(page) || 2);
  let p = n;
  try {
    const { getAuthors, publishedArticles } = await import('@/lib/data');
    const { PER } = await import('@/components/AuthorView');
    const au = (await getAuthors()).find((x) => x.slug === s);
    if (au) { const total = (await publishedArticles()).filter((a) => a.author === au.id).length; p = Math.min(n, Math.max(1, Math.ceil(total / PER))); }
  } catch {}
  return { alternates: { canonical: `/author/${encodeURIComponent(s)}/${p}` } };
}

export default async function Page({ params }) {
  const { slug, page } = await params;
  return <AuthorView slug={decodeURIComponent(slug)} page={Math.max(2, Number(page) || 2)} />;
}
