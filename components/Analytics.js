'use client';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
const ID = 'G-404SY2JJCS';
export default function Analytics() {
  const p = usePathname() || '';
  if (p.startsWith('/admin')) return null;
  return (
    <>
      <Script id="ga-init" strategy="lazyOnload">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});gtag('js',new Date());gtag('config','${ID}',{anonymize_ip:true,allow_google_signals:false});`}</Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} strategy="lazyOnload" />
    </>
  );
}
