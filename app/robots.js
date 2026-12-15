import { siteUrl } from '@/lib/data';
// The dashboard is not listed here on purpose: it answers 404 everywhere except its own
// unguessable path, and naming it in robots.txt would only advertise it.
export default function robots() { return { rules: [{ userAgent: '*', allow: '/', disallow: ['/search'] }], sitemap: [siteUrl() + '/sitemap.xml', siteUrl() + '/news-sitemap.xml'] }; }
