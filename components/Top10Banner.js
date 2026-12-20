'use client';
import Link from 'next/link';

// بانر «أهم أخبار النهارده»: صورة ويب (مش ملف يتحمل)، بتتحول على ملخص اليوم.
// منع الحفظ بالزر اليمين والضغطة الطويلة قد الإمكان في المتصفح.
export default function Top10Banner({ href }) {
  if (!href) return null;
  return (
    <section className="b10wrap"><div className="w">
      <Link href={href} className="b10" draggable={false}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}>
        <picture>
          <source media="(max-width: 760px)" srcSet="/banner-digest-mobile.jpg" />
          <img src="/banner-digest-desktop.jpg" alt="أهم أخبار النهارده في مكان واحد — اقرأ الملخص" draggable="false" />
        </picture>
      </Link>
    </div></section>
  );
}
