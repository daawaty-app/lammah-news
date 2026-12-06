export default { reactStrictMode: true, images: { unoptimized: true }, poweredByHeader: false, experimental: { serverActions: { bodySizeLimit: '8mb' } },
  async redirects() { return [
    // Duplicate consolidation: the earlier, shorter copy of the Bondi anniversary story
    // now 301s to the fuller article published later the same day.
    { source: '/article/bondi-beach-hanukkah-attack-anniversary-we-are-one-concert-albanese-2026', destination: '/article/bondi-beach-attack-first-anniversary-commemoration-sydney-albanese-thwi', permanent: true },
  ]; },
  async rewrites() { return [
    { source: '/sitemap', destination: '/sitemap.xml' },
    { source: '/sitemap_index.xml', destination: '/sitemap.xml' },
    { source: '/sitemaps.xml', destination: '/sitemap.xml' },
    { source: '/sitemap.xml/', destination: '/sitemap.xml' },
  ]; } };
