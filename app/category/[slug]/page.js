import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getSettings, getCats, publishedArticles, siteUrl } from '@/lib/data';
import { Card, dt } from '@/components/Parts';
export const revalidate = 1800;
// Static (ISR): no searchParams, so a category page is rendered once per revalidate window instead
// of on every visit.
export async function generateStaticParams() {
  try { return (await getCats()).map((c) => ({ slug: c.slug })); } catch { return []; }
}
export async function generateMetadata({ params }) {
  const { slug } = await params; const s = decodeURIComponent(slug);
  const c = (await getCats()).find((x) => x.slug === s);
  return { title: c?.name || 'قسم', description: c?.desc, alternates: { canonical: `/category/${encodeURIComponent(s)}` } };
}
export default async function Cat({ params }) {
  const { slug } = await params;
  const s = await getSettings(); const cats = await getCats();
  const c = cats.find((x) => x.slug === decodeURIComponent(slug)); if (!c) notFound();
  const all = (await publishedArticles()).filter((a) => a.category === c.id);
  const per = 24; const page = 1;
  const shown = all.slice(0, per);
  const base = siteUrl();
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, url: `${base}/category/${c.slug}`, inLanguage: 'ar', description: c.desc, mainEntity: { '@type': 'ItemList', numberOfItems: all.length, itemListElement: shown.map((a, i) => ({ '@type': 'ListItem', position: (page - 1) * per + i + 1, url: `${base}/article/${encodeURIComponent(a.slug)}`, name: dt(a) })) } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: s.name, item: base + '/' }, { '@type': 'ListItem', position: 2, name: c.name, item: `${base}/category/${c.slug}` }] },
  ];
  return (<div className="w sec">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <div className="ph1"><h1>{c.name}</h1><p>{c.desc}</p></div>
    {all.length === 0 ? <p>لا توجد مقالات في هذا القسم بعد.</p> : <div className="grid g3">{shown.map((a) => <Card key={a.id} a={a} cats={cats} />)}</div>}
    <div style={{ marginTop: 8, fontSize: 14, fontWeight: 700 }}><Link href="/archive" style={{ color: 'var(--link)' }}>كل مقالات {s.name} ←</Link></div>
  </div>);
}
