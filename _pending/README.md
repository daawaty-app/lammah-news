# Pending publish queue

If lammah-news.vercel.app is down (Vercel pause, 402/403/5xx, or the admin API refuses), articles
are written here instead of being lost, then published in order the moment the site answers again.

Each entry is one folder `YYYY-MM-DDTHHMM-<slug>/` containing:
- `article.json` — the exact object the admin API expects under `{article: ...}` (title, slug,
  category, excerpt, body, tags, keywords, image credit fields, breaking, brkHours, status
  "published", publishedAt).
- `cover.jpg` — the 1200x675 cover that goes with it.

Rules:
- Write the article with its real `publishedAt` (the time it was written), so a resumed site keeps
  the original timeline instead of bunching everything at the resume moment.
- Drain oldest first. After a successful publish, delete the folder in the same commit.
- Nothing here is public. It only exists so a pause cannot lose a story.
