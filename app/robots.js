import { siteUrl } from '@/lib/data';
export default function robots() { return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/admin', '/search'] }], sitemap: [siteUrl() + '/sitemap.xml', siteUrl() + '/news-sitemap.xml'] }; }
