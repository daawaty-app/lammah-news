import { notFound } from 'next/navigation';
import { adminPath, isAdmin } from '@/lib/auth';
import Admin from '@/components/Admin';

export const metadata = { title: 'لوحة التحكم', robots: { index: false, follow: false, nocache: true } };
export const dynamic = 'force-dynamic';

// The only address that serves the dashboard. Every other single-segment path (including
// /admin and /admin/anything) falls through to notFound(), so the panel is not discoverable.
export default async function Page({ params }) {
  const { secret } = await params;
  if ('/' + secret !== adminPath()) notFound();
  return <Admin authed={await isAdmin()} />;
}
