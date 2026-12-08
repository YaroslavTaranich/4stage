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

Бакет создаётся автоматически сервисом `minio-init`. Когда Payload запущен
на хосте через `yarn dev:cms`, задайте настройки S3 в `apps/cms/.env.local`.
Используйте `S3_ENDPOINT=http://127.0.0.1:9000` с портом из
`MINIO_PORT`, имя бакета из `MINIO_BUCKET` и учётные данные локального MinIO.
Имя хоста `minio` доступно контейнерам Compose.

Галерея и изображения карточек выбираются из коллекции **Media**. При
загрузке через Payload файл сохраняется в бакете, а запись с полями Alt,
Title, Tags, именем файла, MIME-типом, размером и URL — в PostgreSQL. В
блоке страницы хранится ссылка на эту запись. Раздел **Media** позволяет
найти файл и править его метаданные. Файлы, добавленные напрямую в
бакет, нужно зарегистрировать в Media, чтобы они появились в выборе.

При проверке загрузки сохраните файл через Payload, убедитесь, что объект
появился в MinIO, а URL записи Media возвращает его содержимое.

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

## Перенос главной в страницы

Подготовьте копию базы CMS и примените к ней актуальную схему Payload,
запустив CMS в режиме разработки с этой базой. Для команды переноса задайте
`DATABASE_URL` копии и `PAYLOAD_SECRET` этого окружения. Из корня репозитория
сначала проверьте, что блоки читаются и проходят валидацию, затем выполните перенос.

```sh
yarn workspace @4stage/cms migrate:home
yarn workspace @4stage/cms migrate:home --apply
```

Первый вызов проверяет данные. Вызов с `--apply` создаёт опубликованную
«Главную» в коллекции «Страницы». Повторный запуск оставляет запись с её
текущим содержимым. Исходный документ `home-page` сохраняется для отката.
До переноса дерево и сайт используют прежний источник. После переноса
редактируйте главную через корень дерева «Страницы».

Сравните `/`, ранее опубликованные пути и блоки до и после переноса. Проверьте,
что в sitemap один адрес главной. У главной можно сохранять черновики и
публиковать изменения. Действие «Снять с публикации» доступно только для других
страниц. Для переноса перед выпуском сначала разверните актуальную схему базы
и сохраните её резервную копию.

## Перенос нижних секций страниц в блоки

На копии базы с актуальной схемой задайте `DATABASE_URL` и `PAYLOAD_SECRET`.
Первый вызов покажет число записей и версий с данными для переноса. Второй
перенесёт их. Если главная ещё хранится в глобальном документе, сначала
перенесите её в коллекцию «Страницы».

```sh
yarn workspace @4stage/cms migrate:page-content
yarn workspace @4stage/cms migrate:page-content --apply
```

Команда дописывает в конец прежнего списка нижнюю форму, FAQ и связанные
страницы в том порядке, в котором они показывались на сайте. Форма с
собственным `intent` сохраняет старый тип, чтобы прежнее значение продолжало
передаваться. Опубликованная запись и сохранённые версии обрабатываются
отдельно, в одной транзакции на страницу. Повторный запуск пропускает
перенесённые данные.

Действующие блоки предложений заменяются блоками «Текст» на том же месте
с Markdown-списком ссылок. Блоки со ссылками на недоступные или
неопубликованные предложения сохраняются в исходном виде для разбора
редактором. Если предложение позже меняет адрес или снимается с публикации,
готовую Markdown-ссылку правит редактор.

Перед запуском на рабочей базе сделайте резервную копию и приостановите
редактирование в CMS на время записи. Сравните публичный вид, порядок блоков
и черновики на копии. Старые поля остаются в схеме до завершения переноса.

## Предложения Make Smeta

Общий контракт, статусы и порядок совместного прогона описаны в
[плане интеграции](../../make-smeta/docs/4stage-integration.md).

В окружениях Payload и web задайте одинаковый серверный
`FOURSTAGE_INTEGRATION_TOKEN` и доступный из каждого процесса `MAKE_SMETA_URL`.
Например, для локального web используйте `http://localhost:3302`, а для Payload
в Docker Desktop используйте `http://host.docker.internal:3302`. Для теста
обычной формы задайте `EXTERNAL_API_BASE_URL` локального приёмника.

Создайте предложение в Payload, выберите активный комплект и подтвердите
импорт состава. Добавьте обложку, фотографии и описание. Для бэклайна включите
«Бэклайн с уточнением райдера». После публикации предложение доступно по
`/proposals/<slug>`. Блок «Предложения» размещает ссылки на эту публикацию в
разделах нескольких страниц. Чтобы пересмотреть позиции, откройте
нужный комплект в списке, нажмите «Обновить»,
сохраните черновик и опубликуйте его, когда редактура завершена.

Публичная форма привязана к показанной версии. При сбое повторная отправка
из открытой формы использует прежний ID заявки. Подтверждение приёма
отображается в форме.

При подтверждении импорта заполнится цена «от» из Make Smeta, если она
доступна. Поле можно изменить перед публикацией. «Текст состава на сайте»
первоначально заполняется из списка позиций. Перепишите его для клиентов,
если нужно. При повторном импорте ручные правки сохраняются.

Список комплектов показывает число позиций. Стрелка раскрывает состав.
Кнопка «Выбрать» или «Обновить» меняет состав для расчёта, а «Вставить»
добавляет Markdown-список в конец текста предложения. Редактор UIW
поддерживает стандартный Markdown и расширения GitHub, включая таблицы и
списки задач, а также переключение между исходником и предпросмотром.

Под полями «Адрес» предложения и «Slug» страницы есть ссылки на их опубликованные версии.
В окружении Payload задайте публичный адрес web через `SITE_URL`. Для
локального прогона на порту 3300 используйте `http://localhost:3300`.
На тестовом стенде с общим доменом для Payload и web можно оставить
`SITE_URL` пустым в production-сборке, тогда ссылка будет относительной.
