import { ArchiveView } from '@/components/ArchiveView';

// Page one of the archive: fully static. Deeper pages are their own static paths (/archive/2 ...),
// and the old "?page=N" links 308 to them (next.config.mjs), so this route never renders per visit.
export const revalidate = 3600;

export const metadata = {
  title: 'كل المقالات',
  description: 'أرشيف لماح: كل المقالات المنشورة مرتبة بالشهر مع روابط مباشرة لكل مقال.',
  alternates: { canonical: '/archive' },
};

export default async function Page() { return <ArchiveView page={1} />; }
