export default function manifest() {
  return {
    name: 'لماح',
    short_name: 'لماح',
    description: 'لماح: عينك عالتفصيلة. أخبار موثقة وتفاصيل.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    dir: 'rtl',
    lang: 'ar',
    background_color: '#0b0d08',
    theme_color: '#C4F019',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
