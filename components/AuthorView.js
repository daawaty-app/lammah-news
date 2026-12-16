import { notFound } from 'next/navigation';
import { getAuthors, getCats, publishedArticles } from '@/lib/data';
import { Card, Pager } from '@/components/Parts';

// Every article by an author stays reachable: 60 per page with deeper pages on their own path,
// so the page never renders the whole archive (the main author holds every article) at once.
export const PER = 60;

export async function AuthorView({ slug, page }) {
  const au = (await getAuthors()).find((x) => x.slug === slug);
  if (!au) notFound();
  const cats = await getCats();
  const all = (await publishedArticles()).filter((a) => a.author === au.id);
  const pages = Math.max(1, Math.ceil(all.length / PER));
  // Same rule as the archive: past the end shows the last page rather than a dead end.
  const pg = Math.min(Math.max(1, page), pages);
  const list = all.slice((pg - 1) * PER, pg * PER);
  return (<div className="w sec"><div className="ph1"><h1>{au.name}</h1>{au.beat ? <p style={{ fontWeight: 700, margin: '4px 0 0' }}>{au.beat}</p> : null}<p>{au.bio}</p>{au.editorial ? <p style={{ fontSize: 13, opacity: 0.75, margin: '6px 0 0' }}>اسم تحريري ضمن فريق لماح</p> : null}</div>
    <div className="grid g3">{list.map((a) => <Card key={a.id} a={a} cats={cats} />)}</div>
    <Pager page={pg} pages={pages} base={'/author/' + encodeURIComponent(au.slug)} pathMode />
  </div>);
}
