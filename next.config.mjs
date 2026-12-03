export default { reactStrictMode: true, images: { unoptimized: true }, poweredByHeader: false, experimental: { serverActions: { bodySizeLimit: '8mb' } },
  async rewrites() { return [
    { source: '/sitemap', destination: '/sitemap.xml' },
    { source: '/sitemap_index.xml', destination: '/sitemap.xml' },
    { source: '/sitemaps.xml', destination: '/sitemap.xml' },
    { source: '/sitemap.xml/', destination: '/sitemap.xml' },
  ]; } };
