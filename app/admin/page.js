import { isAdmin } from '@/lib/auth';
import Admin from './Admin';
export const metadata = { title: 'لوحة التحكم', robots: { index: false } };
export const dynamic = 'force-dynamic';
export default async function Page() { return <Admin authed={await isAdmin()} />; }
