import { notFound } from 'next/navigation';
import { getPages } from '@/lib/data';
import { md } from '@/lib/md';
import { ContactForm } from '@/components/Client';
export const revalidate = 86400;
export async function generateStaticParams() {
  try { return Object.keys(await getPages()).map((k) => ({ slug: k })); } catch { return []; }
}
export async function generateMetadata({ params }) {
  const { slug } = await params; const s = decodeURIComponent(slug);
  const p = (await getPages())[s];
  return { title: p?.title || 'صفحة', alternates: { canonical: `/p/${encodeURIComponent(s)}` } };
}
export default async function Page({ params }) {
  const { slug } = await params; const p = (await getPages())[decodeURIComponent(slug)]; if (!p || p.hidden) notFound();
  return (<div className="w sec"><div className="art"><div className="ph1"><h1>{p.title}</h1></div>
    <div className="body" dangerouslySetInnerHTML={{ __html: md(p.body) }} />
    {p.form && <ContactForm />}</div></div>);
}
