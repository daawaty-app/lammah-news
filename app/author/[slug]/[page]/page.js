import { AuthorView } from '@/components/AuthorView';

export const revalidate = 21600;
export const dynamicParams = true;

export async function generateMetadata({ params }) {
  const { slug, page } = await params;
  const s = decodeURIComponent(slug); const n = Number(page) || 2;
  return { alternates: { canonical: `/author/${encodeURIComponent(s)}/${n}` } };
}

export default async function Page({ params }) {
  const { slug, page } = await params;
  return <AuthorView slug={decodeURIComponent(slug)} page={Math.max(2, Number(page) || 2)} />;
}
