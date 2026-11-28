// IndexNow: tells Bing, Yandex, Seznam, Naver etc. about new/updated pages right when we publish.
export const INDEXNOW_KEY = '98258f8aab0ce5905834f045bdf5f226';
export async function pingIndexNow(urls) {
  try {
    const host = 'lammah-news.vercel.app';
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: 'https://' + host + '/' + INDEXNOW_KEY + '.txt', urlList: urls }),
      signal: AbortSignal.timeout(4000),
    });
    return r.status;
  } catch { return 0; }
}
