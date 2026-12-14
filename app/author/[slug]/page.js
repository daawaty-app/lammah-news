import { AuthorView } from '@/components/AuthorView';

export const revalidate = 21600;

export async function generateStaticParams() {
  try {
    const { getAuthors } = await import('@/lib/data');
    return (await getAuthors()).map((a) => ({ slug: a.slug }));
  } catch { return []; }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { alternates: { canonical: `/author/${encodeURIComponent(decodeURIComponent(slug))}` } };
}

export default async function Page({ params }) {
  const { slug } = await params;
  return <AuthorView slug={decodeURIComponent(slug)} page={1} />;
}
