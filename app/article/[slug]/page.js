import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSettings, getCats, getAuthors, publishedArticles, getArticleBySlug, siteUrl, fmtDT } from '@/lib/data';
import { md, readMins, plain } from '@/lib/md';
import { Card, CatTag } from '@/components/Parts';
import { Share, ViewTracker } from '@/components/Client';

export async function generateMetadata({ params }) {
  const { slug } = await params; const a = await getArticleBySlug(decodeURIComponent(slug)); if (!a) return {};
  const img = a.image ? [a.image] : undefined;
  return { title: a.seoTitle || a.title, description: a.seoDesc || a.excerpt || plain(a.body).slice(0, 160),
    openGraph: { title: a.title, description: a.excerpt, type: 'article', publishedTime: new Date(a.publishedAt).toISOString(), images: img }, twitter: { card: 'summary_large_image' } };
}
export default async function Article({ params }) {
  const { slug } = await params; const a = await getArticleBySlug(decodeURIComponent(slug));
  if (!a || (a.status === 'draft') || (a.status === 'scheduled' && a.publishedAt > Date.now())) notFound();
  const cats = await getCats(); const authors = await getAuthors(); const s = await getSettings();
  const au = authors.find((x) => x.id === a.author);
  const related = (await publishedArticles()).filter((x) => x.id !== a.id && (x.category === a.category || (x.tags || []).some((t) => (a.tags || []).includes(t)))).slice(0, 3);
  const url = `${siteUrl()}/article/${encodeURIComponent(a.slug)}`;
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.title, datePublished: new Date(a.publishedAt).toISOString(), author: { '@type': 'Person', name: au?.name || s.name }, publisher: { '@type': 'Organization', name: s.name }, image: a.image || undefined };
  return (<div className="w sec"><article className="art">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <CatTag cats={cats} id={a.category} />
    <h1 className="rv">{a.title}</h1>
    {a.excerpt && <p className="ex">{a.excerpt}</p>}
    <div className="byl meta">
      {au && <Link href={`/author/${au.slug}`} style={{ fontWeight: 800, color: 'var(--text)' }}>{au.name}</Link>}
      <span>{fmtDT(a.publishedAt)}</span><span>قراءة {readMins(a.body).toLocaleString('ar-EG')} دقائق</span><span>{a.views.toLocaleString('ar-EG')} مشاهدة</span>
    </div>
    {a.image && <div className="hero-img"><img src={a.image} alt={a.title} />{(a.imgAuthor || a.imgLic || a.imgNote) && <div className="img-cr">{a.imgNote}{a.imgNote ? ' · ' : ''}{a.imgUrl ? <a href={a.imgUrl} target="_blank" rel="noopener noreferrer">{a.imgTitle || 'الصورة'}</a> : a.imgTitle}{a.imgAuthor ? ` · المصدر: ${a.imgAuthor}` : ''}{a.imgLic ? ` · ${a.imgLic}` : ''} · عبر ويكيميديا كومنز</div>}</div>}
    <div className="body" dangerouslySetInnerHTML={{ __html: md(a.body) }} />
    {a.srcName && <div className="src-line">المصدر: {a.srcUrl ? <a href={a.srcUrl} target="_blank" rel="noopener noreferrer">{a.srcName}</a> : a.srcName} · أُعيدت صياغة الخبر في لماح اعتمادًا على المصدر</div>}
    {(a.tags || []).length > 0 && <div className="tags">{a.tags.map((t) => <Link key={t} href={`/tag/${encodeURIComponent(t)}`}>#{t}</Link>)}</div>}
    <Share url={url} title={a.title} />
    <ViewTracker id={a.id} />
  </article>
  {related.length > 0 && <div style={{ marginTop: 40 }}><div className="sh"><h2>اقرأ أيضًا</h2></div><div className="grid g3">{related.map((r) => <Card key={r.id} a={r} cats={cats} />)}</div></div>}
  </div>);
}
