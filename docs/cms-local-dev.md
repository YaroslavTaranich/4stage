# CMS Local Development (Payload + Postgres + MinIO)

## 1) Start local infrastructure

```bash
cp .env.cms.example .env.cms
docker compose --env-file .env.cms -f docker-compose.cms.yml up -d
```

Services:
- Payload admin: `http://localhost:3001/admin`
- MinIO API: `http://localhost:9000`
- MinIO Console: `http://localhost:9001`
- Postgres: `localhost:5432`

## 2) Configure Next.js to read from Payload

Set in `apps/web/.env.local`:

```env
CMS_PROVIDER="payload"
PAYLOAD_URL="http://localhost:3001"
PAYLOAD_API_TOKEN=""
```

`EXTERNAL_API_*` variables can stay for lead form proxy (`/api/lead`).

## 3) Payload schema already included

Collection `pages`:
- `title`, `slug` (unique)
- `seo` group (`metaTitle`, `metaDescription`, `h1`, `og*`, `canonicalUrl`, `robots`, `schema`)
- `layout` blocks (`section`, `gallery`, `cta`)
- `bottomCta`
- `faq[]`
- `relatedPages[]`

Collection `media`:
- upload-enabled
- `alt`, `title`, `tags[]`

Gallery block in `pages` references `media` via relationship, so in UI можно выбирать изображения из общей библиотеки.

## 4) MinIO storage for uploads

Payload uses S3 plugin via env vars in compose:
- `S3_ENDPOINT=http://minio:9000`
- `S3_BUCKET=cms-media`
- `S3_ACCESS_KEY` / `S3_SECRET_KEY`
- `S3_FORCE_PATH_STYLE=true`

Bucket создаётся автоматически сервисом `minio-init`.

## 5) Smoke test checklist

1. Open `http://localhost:3001/admin`, create first admin user.
2. Create `media` item (upload image).
3. Create `pages` item with `slug=arenda-zvuka` and publish it.
4. In `layout`, add `gallery` block and select uploaded image(s).
5. Run frontend and open `http://localhost:3000/arenda-zvuka`.
6. Verify title/description come from `seo` group.
7. Verify related pages block renders when `relatedPages` is filled.

## 6) Stop everything

```bash
docker compose --env-file .env.cms -f docker-compose.cms.yml down
```

To remove local data volumes too:

```bash
docker compose --env-file .env.cms -f docker-compose.cms.yml down -v
```

## 7) Monorepo scripts

From repository root:

```bash
yarn dev:web
yarn dev:cms
```
