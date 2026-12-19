import fs from 'node:fs';
import path from 'node:path';

// Images that exist as real files under public/imgs are served straight from the CDN.
// Each one gets an explicit rewrite (never a wildcard) so ids that only live in the
// database still fall through to the /api/img/[id] route and keep working.
function staticImgRewrites() {
  try {
    const dir = path.join(process.cwd(), 'public', 'imgs');
    return fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).map((f) => ({ source: '/api/img/' + f.slice(0, -4), destination: '/imgs/' + f }));
  } catch { return []; }
}

export default { reactStrictMode: true, images: { unoptimized: true }, poweredByHeader: false, experimental: { serverActions: { bodySizeLimit: '8mb' } },
  async redirects() { return [
    // The archive used to paginate with "?page=N", which forced a server render of 250 articles
    // on every visit. The pages now live at /archive/N; these rules keep every old link working.
    // page=1 is deliberately absent: /archive?page=1 already serves page one from the static
    // route, and a rule for it would redirect to itself.
    ...Array.from({ length: 29 }, (_, i) => {
      const n = i + 2;
      return { source: '/archive', has: [{ type: 'query', key: 'page', value: String(n) }], destination: '/archive/' + n, permanent: true };
    }),
    // Duplicate consolidation: the earlier, shorter copy of the Bondi anniversary story
    // now 301s to the fuller article published later the same day.
    { source: '/article/bondi-beach-hanukkah-attack-anniversary-we-are-one-concert-albanese-2026', destination: '/article/bondi-beach-attack-first-anniversary-commemoration-sydney-albanese-thwi', permanent: true },
    // Duplicate consolidation: the shorter China-Russia copy (deleted 9 Dec) now 301s to the fuller article.
    { source: '/article/china-russia-strategic-security-consultation-shoigu-wang-yi-dec8', destination: '/article/china-russia-strategic-security-consultation-beijing-dec8', permanent: true },
    // Duplicate consolidation, 9 Dec 2026: the shorter/duplicate copy now 301s to the kept article.
    { source: '/article/egyptian-exchange-egx30-sunday-session-decline-market-cap-16-billion-n94r', destination: '/article/egyptian-exchange-egx30-sunday-session-decline-market-cap-16-billion', permanent: true },
    { source: '/article/china-humanoid-robot-emotional-companionship-rules-kupp', destination: '/article/china-humanoid-robot-emotional-companionship-rules', permanent: true },
    { source: '/article/china-humanoid-robot-emotional-companionship-rules-lzwk', destination: '/article/china-humanoid-robot-emotional-companionship-rules', permanent: true },
    { source: '/article/cambridge-ai-radar-detects-kidney-cancers-ct-screening-trial', destination: '/article/ai-kidney-cancer-screening-cambridge', permanent: true },
    { source: '/article/zamalek-beat-club-africain-1-0-champions-league-opener', destination: '/article/الزمالك-يفتتح-مشواره-في-أبطال-أفريقيا-بفوز-1-0-على-الأفريقي-التونسي', permanent: true },
    // 11 Dec 2026: third slug variant of the same Zamalek/Club Africain opener returned 404 with no sitemap entry; 301 to the live article.
    { source: '/article/zamalek-club-africain-champions-league-opener-first-meeting-15-years', destination: '/article/الزمالك-يفتتح-مشواره-في-أبطال-أفريقيا-بفوز-1-0-على-الأفريقي-التونسي', permanent: true },
    { source: '/article/el-nino-strongest-on-record-november-above-2c-first-time', destination: '/article/el-nino-record-2026-november-above-2c-wmo-pacific-ocean-heat', permanent: true },
    { source: '/article/yoon-suk-yeol-sentence-cut-23-years-drone-case', destination: '/article/seoul-high-court-reduces-yoon-sentence-23-years-north-korea-drone', permanent: true },
    { source: '/article/عاجل-التحالف-بقيادة-السعودية-حرب-اليمن-قد-تنتهي-غدا-إذا-وافق-الحوثيون-على-خريطة-', destination: '/article/المالكي-حرب-اليمن-قد-تنتهي-غدا-إذا-قبل-الحوثيون-خريطة-الطريق-الأممية', permanent: true },
    { source: '/article/reuters-berri-distances-hezbollah-us-saudi-pressure', destination: '/article/berri-distances-hezbollah-us-saudi-pressure', permanent: true },
    { source: '/article/سنتكوم-تدمير-زورق-مسير-إيراني-حاول-زرع-ألغام-بحرية-في-مضيق-هرمز', destination: '/article/عاجل-القيادة-المركزية-الأمريكية-تعلن-تدمير-زورق-إيراني-مسير-حاول-زرع-ألغام-في-مض', permanent: true },
    { source: '/article/دراسة-جديدة-جليد-القطب-الشمالي-للمريخ-أنظف-بكثير-مما-ظن-العلماء', destination: '/article/جليد-القطب-الشمالي-للمريخ-أنظف-بكثير-مما-ظن-العلماء', permanent: true },
    { source: '/article/عاجل-الحوثيون-يتوعدون-بضرب-ميناء-جدة-والموانئ-السعودية-بعد-طلب-التحالف-إخلاء-مين', destination: '/article/عاجل-الحوثيون-يتوعدون-موانئ-السعودية-على-البحر-الأحمر-بعد-تحذير-التحالف-لمدنيي-ر', permanent: true },
    { source: '/article/buto-egypt-buried-mudbrick-structure-26th-dynasty', destination: '/article/buto-tell-el-farain-buried-structure-satellite-radar', permanent: true },
    { source: '/article/روما-يكتسح-مونزا-4-0-ويعود-للمركز-الثاني-ونابولي-يتعثر-أمام-ساسولو', destination: '/article/روما-يكتسح-مونزا-4-0-ويعود-وصيفا-للدوري-الإيطالي-ونابولي-يتعثر-أمام-ساسوولو', permanent: true },
    { source: '/article/france-halve-russian-tourist-visas-2027-barrot-narva-schengen-diplomat-controls', destination: '/article/france-halves-russian-tourist-visas-2027-schengen-diplomat-controls', permanent: true },
    { source: '/article/kyiv-shopping-centre-russian-missile-four-killed', destination: '/article/russian-strike-kyiv-obolon-shopping-centre-four-killed', permanent: true },
    { source: '/article/azerbaijan-rejects-iran-criticism-aliyev-nuclear-remarks-baqaei-baku-protest', destination: '/article/azerbaijan-rejects-iran-criticism-aliyev-nuclear-remarks-white-house', permanent: true },
    { source: '/article/narooma-handkerchief-beach-shark-attack-surfer-missing-nsw-search', destination: '/article/surfer-killed-shark-attack-handkerchief-beach-narooma-nsw-south-coast', permanent: true },
    { source: '/article/wef-picks-christine-lagarde-as-next-chair-davos', destination: '/article/wef-offers-chair-to-christine-lagarde', permanent: true },
    { source: '/article/china-cr450-design-finalization-400kmh-world-fastest-high-speed-train', destination: '/article/china-cr450-fastest-high-speed-train-400-kmh-design-finalized', permanent: true },
    { source: '/article/oecd-raises-global-growth-forecast-2026', destination: '/article/oecd-economic-outlook-2026-global-growth-3-2-warning', permanent: true },
    { source: '/article/wall-street-23-hour-trading-launch-asia-dec7', destination: '/article/us-exchanges-23-5-overnight-trading-nasdaq-nyse-arca-start', permanent: true },
    { source: '/article/philippines-china-coast-guard-water-cannon-ilocos-norte-teresa-magbanua-tan-suo-', destination: '/article/philippines-china-water-cannon-protest-ilocos-dec7', permanent: true },
    { source: '/article/brazil-supreme-court-dosimetria-law-bolsonaro-sentence-reduction', destination: '/article/brazil-stf-dosimetry-law-bolsonaro-sentence-majority', permanent: true },
    { source: '/article/air-pollution-half-tuberculosis-cases-worldwide-rutgers', destination: '/article/rutgers-air-pollution-pm25-tuberculosis-global-cases-study', permanent: true },
    { source: '/article/houthis-strike-al-faisaliah-tower-riyadh-power-station-farasan-dec7', destination: '/article/saudi-coalition-farasan-island-power-plant-houthi-attack-dec7', permanent: true },
    { source: '/article/uae-withdraws-sudan-quartet-gargash', destination: '/article/uae-withdraws-sudan-quad-khartoum-welcomes', permanent: true },
    { source: '/article/bacteria-new-species-random-changes-cuhk-sulfitobacter', destination: '/article/bacteria-new-species-genetic-drift-not-selection-cuhk-nature-communications', permanent: true },
    { source: '/article/gaza-floods-12-displacement-camps-103630-tents-damaged-storms-media-office', destination: '/article/gaza-storms-103000-tents-flooded-220000-displaced-winter-shelter', permanent: true },
    { source: '/article/ديربي-الميرسيسايد-ليفربول-يتعادل-مع-إيفرتون-1-1-بهدف-ذاتي-من-فريمبونغ', destination: '/article/تعادل-إيفرتون-وليفربول-1-1-في-ديربي-ميرسيسايد-بعد-هدف-عكسي', permanent: true },
    { source: '/article/egypt-weather-low-pressure-rain-from-monday', destination: '/article/egypt-weather-outlook-29-november-3-december-rain-from-monday-temperatures-drop', permanent: true },
    { source: '/article/bezos-consortium-approved-liverpool-stake-fsg-1892-holdings-dec7', destination: '/article/liverpool-1892-holdings-bezos-38-percent-fsg-approval-dec7', permanent: true },
    { source: '/article/vape-residue-pregnancy-offspring-lung-development-uts-scientific-reports', destination: '/article/uts-vape-residue-pregnancy-offspring-lung-development-mice', permanent: true },
    { source: '/article/ahly-primeiro-de-agosto-confederation-cup-group-opener-cairo-stadium', destination: '/article/الأهلي-يستهل-مشواره-في-الكونفدرالية-بفوز-كبير-4-0-على-بريميرو-دي-أغوستو', permanent: true },
    { source: '/article/zelensky-libya-cruiser-attack-uncoordinated-meloni', destination: '/article/زيلينسكي-هجوم-ليبيا-استهدف-سفينة-روسية-وتم-دون-تنسيق-مع-الشركاء-الأوروبيين', permanent: true },
    { source: '/article/woolworths-australia-cyber-breach-14-million-customer-records', destination: '/article/woolworths-data-breach-14-million-customer-records-everyday-rewards', permanent: true },
    // Percent-encoded sources for the Arabic slugs above: Next matches the encoded pathname.
    { source: '/article/%D8%B9%D8%A7%D8%AC%D9%84-%D8%A7%D9%84%D8%AA%D8%AD%D8%A7%D9%84%D9%81-%D8%A8%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9-%D8%AD%D8%B1%D8%A8-%D8%A7%D9%84%D9%8A%D9%85%D9%86-%D9%82%D8%AF-%D8%AA%D9%86%D8%AA%D9%87%D9%8A-%D8%BA%D8%AF%D8%A7-%D8%A5%D8%B0%D8%A7-%D9%88%D8%A7%D9%81%D9%82-%D8%A7%D9%84%D8%AD%D9%88%D8%AB%D9%8A%D9%88%D9%86-%D8%B9%D9%84%D9%89-%D8%AE%D8%B1%D9%8A%D8%B7%D8%A9-', destination: '/article/%D8%A7%D9%84%D9%85%D8%A7%D9%84%D9%83%D9%8A-%D8%AD%D8%B1%D8%A8-%D8%A7%D9%84%D9%8A%D9%85%D9%86-%D9%82%D8%AF-%D8%AA%D9%86%D8%AA%D9%87%D9%8A-%D8%BA%D8%AF%D8%A7-%D8%A5%D8%B0%D8%A7-%D9%82%D8%A8%D9%84-%D8%A7%D9%84%D8%AD%D9%88%D8%AB%D9%8A%D9%88%D9%86-%D8%AE%D8%B1%D9%8A%D8%B7%D8%A9-%D8%A7%D9%84%D8%B7%D8%B1%D9%8A%D9%82-%D8%A7%D9%84%D8%A3%D9%85%D9%85%D9%8A%D8%A9', permanent: true },
    { source: '/article/%D8%B3%D9%86%D8%AA%D9%83%D9%88%D9%85-%D8%AA%D8%AF%D9%85%D9%8A%D8%B1-%D8%B2%D9%88%D8%B1%D9%82-%D9%85%D8%B3%D9%8A%D8%B1-%D8%A5%D9%8A%D8%B1%D8%A7%D9%86%D9%8A-%D8%AD%D8%A7%D9%88%D9%84-%D8%B2%D8%B1%D8%B9-%D8%A3%D9%84%D8%BA%D8%A7%D9%85-%D8%A8%D8%AD%D8%B1%D9%8A%D8%A9-%D9%81%D9%8A-%D9%85%D8%B6%D9%8A%D9%82-%D9%87%D8%B1%D9%85%D8%B2', destination: '/article/%D8%B9%D8%A7%D8%AC%D9%84-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D8%A7%D9%84%D9%85%D8%B1%D9%83%D8%B2%D9%8A%D8%A9-%D8%A7%D9%84%D8%A3%D9%85%D8%B1%D9%8A%D9%83%D9%8A%D8%A9-%D8%AA%D8%B9%D9%84%D9%86-%D8%AA%D8%AF%D9%85%D9%8A%D8%B1-%D8%B2%D9%88%D8%B1%D9%82-%D8%A5%D9%8A%D8%B1%D8%A7%D9%86%D9%8A-%D9%85%D8%B3%D9%8A%D8%B1-%D8%AD%D8%A7%D9%88%D9%84-%D8%B2%D8%B1%D8%B9-%D8%A3%D9%84%D8%BA%D8%A7%D9%85-%D9%81%D9%8A-%D9%85%D8%B6', permanent: true },
    { source: '/article/%D8%AF%D8%B1%D8%A7%D8%B3%D8%A9-%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D8%AC%D9%84%D9%8A%D8%AF-%D8%A7%D9%84%D9%82%D8%B7%D8%A8-%D8%A7%D9%84%D8%B4%D9%85%D8%A7%D9%84%D9%8A-%D9%84%D9%84%D9%85%D8%B1%D9%8A%D8%AE-%D8%A3%D9%86%D8%B8%D9%81-%D8%A8%D9%83%D8%AB%D9%8A%D8%B1-%D9%85%D9%85%D8%A7-%D8%B8%D9%86-%D8%A7%D9%84%D8%B9%D9%84%D9%85%D8%A7%D8%A1', destination: '/article/%D8%AC%D9%84%D9%8A%D8%AF-%D8%A7%D9%84%D9%82%D8%B7%D8%A8-%D8%A7%D9%84%D8%B4%D9%85%D8%A7%D9%84%D9%8A-%D9%84%D9%84%D9%85%D8%B1%D9%8A%D8%AE-%D8%A3%D9%86%D8%B8%D9%81-%D8%A8%D9%83%D8%AB%D9%8A%D8%B1-%D9%85%D9%85%D8%A7-%D8%B8%D9%86-%D8%A7%D9%84%D8%B9%D9%84%D9%85%D8%A7%D8%A1', permanent: true },
    { source: '/article/%D8%B9%D8%A7%D8%AC%D9%84-%D8%A7%D9%84%D8%AD%D9%88%D8%AB%D9%8A%D9%88%D9%86-%D9%8A%D8%AA%D9%88%D8%B9%D8%AF%D9%88%D9%86-%D8%A8%D8%B6%D8%B1%D8%A8-%D9%85%D9%8A%D9%86%D8%A7%D8%A1-%D8%AC%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%86%D8%A6-%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9-%D8%A8%D8%B9%D8%AF-%D8%B7%D9%84%D8%A8-%D8%A7%D9%84%D8%AA%D8%AD%D8%A7%D9%84%D9%81-%D8%A5%D8%AE%D9%84%D8%A7%D8%A1-%D9%85%D9%8A%D9%86', destination: '/article/%D8%B9%D8%A7%D8%AC%D9%84-%D8%A7%D9%84%D8%AD%D9%88%D8%AB%D9%8A%D9%88%D9%86-%D9%8A%D8%AA%D9%88%D8%B9%D8%AF%D9%88%D9%86-%D9%85%D9%88%D8%A7%D9%86%D8%A6-%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%A8%D8%AD%D8%B1-%D8%A7%D9%84%D8%A3%D8%AD%D9%85%D8%B1-%D8%A8%D8%B9%D8%AF-%D8%AA%D8%AD%D8%B0%D9%8A%D8%B1-%D8%A7%D9%84%D8%AA%D8%AD%D8%A7%D9%84%D9%81-%D9%84%D9%85%D8%AF%D9%86%D9%8A%D9%8A-%D8%B1', permanent: true },
    { source: '/article/%D8%B1%D9%88%D9%85%D8%A7-%D9%8A%D9%83%D8%AA%D8%B3%D8%AD-%D9%85%D9%88%D9%86%D8%B2%D8%A7-4-0-%D9%88%D9%8A%D8%B9%D9%88%D8%AF-%D9%84%D9%84%D9%85%D8%B1%D9%83%D8%B2-%D8%A7%D9%84%D8%AB%D8%A7%D9%86%D9%8A-%D9%88%D9%86%D8%A7%D8%A8%D9%88%D9%84%D9%8A-%D9%8A%D8%AA%D8%B9%D8%AB%D8%B1-%D8%A3%D9%85%D8%A7%D9%85-%D8%B3%D8%A7%D8%B3%D9%88%D9%84%D9%88', destination: '/article/%D8%B1%D9%88%D9%85%D8%A7-%D9%8A%D9%83%D8%AA%D8%B3%D8%AD-%D9%85%D9%88%D9%86%D8%B2%D8%A7-4-0-%D9%88%D9%8A%D8%B9%D9%88%D8%AF-%D9%88%D8%B5%D9%8A%D9%81%D8%A7-%D9%84%D9%84%D8%AF%D9%88%D8%B1%D9%8A-%D8%A7%D9%84%D8%A5%D9%8A%D8%B7%D8%A7%D9%84%D9%8A-%D9%88%D9%86%D8%A7%D8%A8%D9%88%D9%84%D9%8A-%D9%8A%D8%AA%D8%B9%D8%AB%D8%B1-%D8%A3%D9%85%D8%A7%D9%85-%D8%B3%D8%A7%D8%B3%D9%88%D9%88%D9%84%D9%88', permanent: true },
    { source: '/article/%D8%AF%D9%8A%D8%B1%D8%A8%D9%8A-%D8%A7%D9%84%D9%85%D9%8A%D8%B1%D8%B3%D9%8A%D8%B3%D8%A7%D9%8A%D8%AF-%D9%84%D9%8A%D9%81%D8%B1%D8%A8%D9%88%D9%84-%D9%8A%D8%AA%D8%B9%D8%A7%D8%AF%D9%84-%D9%85%D8%B9-%D8%A5%D9%8A%D9%81%D8%B1%D8%AA%D9%88%D9%86-1-1-%D8%A8%D9%87%D8%AF%D9%81-%D8%B0%D8%A7%D8%AA%D9%8A-%D9%85%D9%86-%D9%81%D8%B1%D9%8A%D9%85%D8%A8%D9%88%D9%86%D8%BA', destination: '/article/%D8%AA%D8%B9%D8%A7%D8%AF%D9%84-%D8%A5%D9%8A%D9%81%D8%B1%D8%AA%D9%88%D9%86-%D9%88%D9%84%D9%8A%D9%81%D8%B1%D8%A8%D9%88%D9%84-1-1-%D9%81%D9%8A-%D8%AF%D9%8A%D8%B1%D8%A8%D9%8A-%D9%85%D9%8A%D8%B1%D8%B3%D9%8A%D8%B3%D8%A7%D9%8A%D8%AF-%D8%A8%D8%B9%D8%AF-%D9%87%D8%AF%D9%81-%D8%B9%D9%83%D8%B3%D9%8A', permanent: true },
  ]; },
  async headers() { const h = [{ key: 'cache-control', value: 'public, max-age=31536000, s-maxage=31536000, immutable' }]; return [{ source: '/imgs/:path*', headers: h }, { source: '/api/img/:path*', headers: h },
    // Deep pagination (?page=2 and up) is a duplicate of /news (canonical already points there): keep it out of the index, keep links followable.
    { source: '/news', has: [{ type: 'query', key: 'page', value: '([2-9]|[1-9][0-9]+)' }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] },
    // صفحات الدايجست اليومي بتعيد نفس محتوى اليوم: noindex, follow
    { source: '/article/:slug(digest-.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }] }]; },
  async rewrites() { return [...staticImgRewrites(),
    { source: '/sitemap', destination: '/sitemap.xml' },
    { source: '/sitemap_index.xml', destination: '/sitemap.xml' },
    { source: '/sitemaps.xml', destination: '/sitemap.xml' },
    { source: '/sitemap.xml/', destination: '/sitemap.xml' },
  ]; } };
