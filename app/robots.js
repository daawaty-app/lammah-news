import { siteUrl } from '@/lib/data';
export default function robots() { return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/admin'] }], sitemap: siteUrl() + '/sitemap.xml' }; }
