import ReadTools from '../../../components/ReadTools';
import { isBrk } from '@/lib/brk';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSettings, getCats, getAuthors, publishedArticles, getArticleBySlug, siteUrl, fmtDT } from '@/lib/data';
import { md, readMins, plain } from '@/lib/md';
import { Card, CatTag, BrkBadge, Bds, dt, AdBanner } from '@/components/Parts';
import { relatedFor } from '@/lib/related';
import { Share, ViewTracker, ImgInfo, FontPop } from '@/components/Client';
import { NOINDEX } from '@/lib/noindex';

export const revalidate = false;
export const dynamicParams = true;
// Prerender the newest articles at build time; every other slug renders on first request and is
// then held in the ISR cache for 300s, or until a publish/edit purges it (lib/data purgePages).
export async function generateStaticParams() {
  try { return (await publishedArticles()).slice(0, 24).map((x) => ({ slug: x.slug })); } catch { return []; }
}

export async function generateMetadata({ params }) {
  const { slug } = await params; const a = await getArticleBySlug(decodeURIComponent(slug)); if (!a) return {};
  const st0 = await getSettings();
  const ogSrc = a.ogImage || a.image || '/og-brand.jpg'; const img = ogSrc ? [{ url: ogSrc, width: 1200, height: 675, alt: a.title }] : undefined;
  const seoT = (a.seoTitle || a.title).replace(new RegExp('\\s*[|\\uFF5C\\u2014\\u2013-]\\s*' + (st0?.name || '') + '\\s*$'), '');
  return { ...(NOINDEX.has(a.slug) ? { robots: { index: false, follow: true, googleBot: { index: false, follow: true } } } : {}),
    title: seoT, description: a.seoDesc || a.excerpt || plain(a.body).slice(0, 160),
    alternates: { canonical: `/article/${encodeURIComponent(a.slug)}` }, openGraph: { title: a.title, description: a.seoDesc || a.excerpt, siteName: st0?.name || 'لماح', type: 'article', url: `/article/${encodeURIComponent(a.slug)}`, locale: 'ar_EG', publishedTime: new Date(a.publishedAt).toISOString(), modifiedTime: new Date(a.updatedAt || a.publishedAt).toISOString(), section: a.category, tags: a.tags, images: img }, twitter: { card: 'summary_large_image', title: a.title, description: a.seoDesc || a.excerpt, images: img } };
}
export default async function Article({ params }) {
  const { slug } = await params; const a = await getArticleBySlug(decodeURIComponent(slug));
  if (!a || (a.status === 'draft') || (a.status === 'scheduled' && a.publishedAt > Date.now())) notFound();
  const cats = await getCats(); const authors = await getAuthors(); const s = await getSettings();
  const au = authors.find((x) => x.id === a.author);
  const related = relatedFor(a, await publishedArticles(), 3);
  const cat = cats.find((c) => c.id === a.category);
  const url = `${siteUrl()}/article/${encodeURIComponent(a.slug)}`;
  const crumb = [{ '@type': 'ListItem', position: 1, name: s.name, item: siteUrl() + '/' }, ...(cat ? [{ '@type': 'ListItem', position: 2, name: cat.name, item: `${siteUrl()}/category/${cat.slug}` }] : []), { '@type': 'ListItem', position: cat ? 3 : 2, name: dt(a), item: url }];
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: (a.seoTitle || a.title).slice(0, 110), description: a.seoDesc || a.excerpt, inLanguage: 'ar', mainEntityOfPage: { '@type': 'WebPage', '@id': `${siteUrl()}/article/${encodeURIComponent(a.slug)}` }, dateModified: new Date(a.updatedAt || a.publishedAt).toISOString(), datePublished: new Date(a.publishedAt).toISOString(), articleSection: cat?.name, url, isPartOf: { '@type': 'WebSite', '@id': siteUrl() + '/#website', url: siteUrl() + '/', name: s.name }, keywords: [...(a.keywords || []), ...(a.tags || [])].filter(Boolean).join(', ') || undefined, author: { '@type': 'Organization', name: s.name, url: siteUrl() + '/' }, publisher: { '@type': 'Organization', '@id': siteUrl() + '/#org', name: s.name, url: `${siteUrl()}/`, logo: { '@type': 'ImageObject', url: `${siteUrl()}/logo-512.png`, width: 512, height: 512 }, sameAs: Object.values(s.social || {}).filter((v) => /^https?:\/\//.test(v || '')) }, image: a.image ? [siteUrl() + a.image] : undefined };
  return (<div className="w sec"><article className="art">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumb }) }} />
    <div className="pr-head"><img src={s.logo || '/logo.png'} alt={s.name} /><span>{s.name} | {s.tagline}</span></div>
    <Bds a={a} cats={cats} big />
    <h1 className={"rv" + (isBrk(a) ? " brk-h" : "")}>{dt(a)}</h1>
    {a.excerpt && <p className="ex">{a.excerpt}</p>}
    <div className="byl meta">
      <span style={{ fontWeight: 800, color: 'var(--text)' }}>{s.name}</span>
      <span>{fmtDT(a.publishedAt)}</span>{(a.updatedAt || 0) - (a.publishedAt || 0) > 1800e3 && <span>آخر تحديث {fmtDT(a.updatedAt)}</span>}<span>قراءة {readMins(a.body).toLocaleString('ar-EG')} دقائق</span><span>{a.views.toLocaleString('ar-EG')} مشاهدة</span>
      <FontPop />
    </div>
    <ReadTools />
    {a.image && <div className="hero-img"><img src={a.image} alt={a.title} />{(a.imgAuthor || a.imgLic) && !/^(cc0|public domain)/i.test(a.imgLic || '') && <ImgInfo title={a.imgTitle} url={a.imgUrl} author={a.imgAuthor} lic={a.imgLic} />}{a.imgCaption && <div className="img-cr">{a.imgCaption}</div>}</div>}
    {a.image && (a.imgAuthor || a.imgLic) && <div className="pr-only pr-cr">الصورة: {[a.imgTitle, a.imgAuthor, a.imgLic].filter(Boolean).join(' - ')}</div>}
    <div className="body" dangerouslySetInnerHTML={{ __html: md(a.body) }} />
    {(a.breaking || a.important) && (a.srcName || a.srcUrl) && <div className="src-line" style={{ fontSize: 13, color: "#6b7560", margin: "6px 0 22px", paddingTop: 10, borderTop: "1px solid rgba(0,0,0,.09)" }}>المصدر: {a.srcUrl ? <a href={a.srcUrl} target="_blank" rel="nofollow noopener noreferrer" style={{ color: "inherit", textDecoration: "underline" }}>{a.srcName || a.srcUrl}</a> : a.srcName}</div>}
    <AdBanner s={s} />
    {(a.tags || []).length > 0 && <div className="tags">{a.tags.map((t) => <Link key={t} href={`/tag/${encodeURIComponent(t)}`}>#{t.trim().replace(/\s+/g, '_')}</Link>)}</div>}
    <div className="pr-only pr-foot"><div>تاريخ النشر: {fmtDT(a.publishedAt)}</div><div>{url}</div></div>
    <Share url={url} title={a.title} />
    <ViewTracker id={a.id} />
  </article>
  {related.length > 0 && <div style={{ marginTop: 40 }}><div className="sh"><h2>اقرأ أيضًا</h2></div><div className="grid g3">{related.map((r) => <Card key={r.id} a={r} cats={cats} />)}</div></div>}
  </div>);
}
