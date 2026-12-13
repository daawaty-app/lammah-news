import Link from 'next/link';
import { getSettings, getCats, publishedArticles, siteUrl, fmtDT } from '@/lib/data';
import { dt, Pager } from '@/components/Parts';

export const revalidate = 3600;

export async function generateMetadata({ searchParams }) {
  const s = await getSettings();
  const arts = await publishedArticles();
  const sp = (await searchParams) || {};
  const page = Math.max(1, Number(sp.page) || 1);
  return {
    title: page > 1 ? `كل المقالات - صفحة ${page}` : 'كل المقالات',
    description: `أرشيف ${s.name}: ${arts.length.toLocaleString('ar-EG')} مقال منشور، مرتبة بالشهر مع روابط مباشرة لكل مقال.`,
    alternates: { canonical: page > 1 ? `/archive?page=${page}` : '/archive' },
  };
}

const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const cairo = (t) => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(t));
  const g = (k) => Number((p.find((x) => x.type === k) || {}).value);
  return { y: g('year'), m: g('month'), d: g('day') };
};

const PER = 250;
export default async function Archive({ searchParams }) {
  const s = await getSettings();
  const cats = await getCats();
  const sp = (await searchParams) || {};
  const page = Math.max(1, Number(sp.page) || 1);
  const all = await publishedArticles();
  const pages = Math.max(1, Math.ceil(all.length / PER));
  const arts = all.slice((page - 1) * PER, page * PER);
  const groups = [];
  let cur = null;
  for (const a of arts) {
    const { y, m, d } = cairo(a.publishedAt || 0);
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (!cur || cur.key !== key) { cur = { key, y, m, label: `${MONTHS[m - 1]} ${y}`, items: [] }; groups.push(cur); }
    cur.items.push({ a, d });
  }
  const base = siteUrl();
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'كل المقالات', url: base + '/archive', inLanguage: 'ar', isPartOf: { '@type': 'WebSite', url: base + '/' }, mainEntity: { '@type': 'ItemList', numberOfItems: all.length, itemListElement: arts.slice(0, 100).map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${base}/article/${encodeURIComponent(a.slug)}`, name: dt(a) })) } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: s.name, item: base + '/' }, { '@type': 'ListItem', position: 2, name: 'كل المقالات', item: base + '/archive' }] },
  ];
  return (
    <div className="w sec">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="ph1">
        <h1>كل المقالات</h1>
        <p>{all.length.toLocaleString('ar-EG')} مقال منشور حتى الآن، مرتبة بالشهر. اضغط أي عنوان لفتح المقال.{pages > 1 ? ` (صفحة ${page.toLocaleString('ar-EG')} من ${pages.toLocaleString('ar-EG')})` : ''}</p>
      </div>
      <div className="tags" style={{ marginBottom: 26 }}>
        {cats.map((c) => <Link key={c.id} href={`/category/${c.slug}`}>{c.name}</Link>)}
        <Link href="/news">آخر الأخبار</Link>
        <Link href="/breaking">عاجل</Link>
      </div>
      {groups.map((g) => (
        <section key={g.key} style={{ marginBottom: 34 }}>
          <div className="sh"><h2>{g.label}</h2><span style={{ fontSize: 14, fontWeight: 700, color: 'var(--muted)' }}>{g.items.length.toLocaleString('ar-EG')} مقال</span></div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '10px 26px' }}>
            {g.items.map(({ a, d }) => (
              <li key={a.id} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 8 }}>
                <Link href={`/article/${encodeURIComponent(a.slug)}`} style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                  <span style={{ flex: 'none', fontSize: 13, fontWeight: 800, color: 'var(--muted)', minWidth: 26 }}>{d.toLocaleString('ar-EG')}</span>
                  <span style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.6 }}>{dt(a)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <Pager page={page} pages={pages} base="/archive" />
      <p style={{ color: 'var(--muted)', fontSize: 14 }}>أحدث مقال: {all[0] ? fmtDT(all[0].publishedAt) : '—'}</p>
    </div>
  );
}
