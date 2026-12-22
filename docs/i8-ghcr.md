# I8.2.1 · Приватная публикация 4stage

22 декабря 2026. Ветка `codex/i8-private-ghcr` от `580d69cabcaab0eeaa5ea4dd914b8b77207e993a` (PR №8). При старте origin/master совпал с удалённым master по git ls-remote. Дерево было чистым, локальный master отставал на 18 коммитов и оставлен на 80dbc91. Итоговый SHA ветки показывает `git rev-parse codex/i8-private-ghcr`. После слияния регистрировать проверенный SHA master.

## Решение до первого запуска

Имена сохранены. Для каждого анонимный запрос GHCR token с областью pull вернул 403, GitHub REST для метаданных пакета без авторизации вернул 401.

- `ghcr.io/yaroslavtaranich/4stage-web`
- `ghcr.io/yaroslavtaranich/4stage-cms`
- `ghcr.io/yaroslavtaranich/4stage-migrate`

Доступность имён, видимость и связь с репозиторием неизвестны. **Публикацию оставить выключенной.** Владелец проверяет каждое имя в Packages. При публичном пакете, чужой привязке или неопределённости остановиться и сообщить в основной чат. Workflow сам не определяет видимость. Для нового пакета после первой записи подтвердить Private и источник YaroslavTaranich/4stage. Для существующего требуются Private, проверенное наследование прав и Write для этого репозитория в Manage Actions access. Проверить чтение по digest отдельной учётной записью с read:packages и отказ анонимному клиенту.

1. Защитить master через PR, запретить удаление и force push, сделать обязательными verify, images и подключённую проверку GitGuardian после сверки имён на PR. Перед ручным выпуском проверить все результаты на том же SHA. Внешние проверки подтверждает согласующий, зависимости workflow охватывают verify и images.
2. Создать ghcr-release только для ветки master с обязательным согласованием. Для независимого ревью нужен второй участник. Согласовать режим владельца при его отсутствии. Не дублировать переменные репозитория в окружении.
3. Оставить базовое contents: read. Только publish использует packages: write через GITHUB_TOKEN. Порядок установки CMS_DOMAIN и кратковременного FIRST_STAGE_PUBLISH, запуска и отключения описан в [инструкции выпуска](releases.md). Для выбора Infra нужен отдельный доступ Actions read к артефактам. Секреты VPS и постоянный PAT публикации не нужны.
4. Проверить сохранность текущего и предыдущего комплектов и digest. Для Infra сохранить ID артефакта, run, attempt, независимую сумму архива и срок хранения. Начать с выбора target=local после регистрации контракта. Эти действия остаются основному чату.

## Сборка и комплект

[Workflow](../.github/workflows/release.yml) использует полные SHA actions, сверенные с тегами upstream. [Сценарий](../deploy/images.sh) проверяет точное совпадение HEAD и SHA запуска, репозиторий, событие, защищённый ref, флаги и домен. Проверочная сборка не входит в реестр. Publish заново собирает тот же SHA без импорта общего кеша. Базовый node:24-slim остаётся плавающим, побайтовая идентичность двух сборок не гарантирована.

Все цели linux/amd64, метки OCI source, revision и version. Тег и версия имеют вид `SHA-run_id-run_attempt`. Web получает PAYLOAD_PUBLIC_URL=https://cms.4stage.ru, CMS использует временное build-only. Оптимизация I2 сохранена в cms-source с production-зависимостями CMS и кешем Yarn в BuildKit. Контекст ограничен исходниками и конфигурацией сборки. Локальные env, ключи, архивы, базы, uploads и Storybook исключены. Сборке нужны реестры зависимостей и базового образа, доступ к VPS не требуется.

Продукт first-stage. Артефакт `first-stage-<версия>` содержит одноимённый .tar.gz и .tar.gz.sha256. Внутри пять файлов ниже и release.env с BUILD_DOMAIN=cms.4stage.ru и WEB_IMAGE, CMS_IMAGE, CMS_MIGRATION_IMAGE по @sha256. Реальный config_sha256 включает release.env и вычисляется после публикации.

Для projects/first-stage/contracts.json под ключом принятого полного SHA передать основному чату следующий объект.

```json
{
  "api": "4stage-page-leads-v1",
  "sources_sha256": "1a784c6d6f736910414c28cefe42ca86d3f342c7d309e4cab7f0021e87d2f933",
  "payload_sha256": "deabb3ad41186e71c07895a33367df3246d18bef115cd21bb5c682b27cf8eed8"
}
```

Обе описи рассчитаны функцией fingerprint Infra по путям от корня и SHA-256 файлов из Git. schema_sha256 равен `64d7dc186878a344ba8589f0fdf89ac4ad9a855c4e45e98c1f9b7996487e8e18`. Состав совпадает с 580d69c.

```text
65f9439608e59458c7a44a132362a6fbaa7a3409c6a8cc565433fa94e6654e01  compose.production.yaml
1d1a25135adc22f007fc35a1eca5f1569ddeff51c3bbe3d1624f650465394405  deploy/guard.sql
f3bb1567bde75e6591a510a102f47de3033d15a74dd79a3ff86950e652c74902  deploy/nginx.conf
103413a9fe47610447221509e47f1019e9b681adf1849b5be99460a70d67d029  deploy/release.sh
c32461b5c505b4da95171b307862ba1a0b1cd20ae8c5afb83bf87ed77fc12347  scripts/lead-limit.sql
9201718a6eb64e7dabe8c985b45f7fa6c51b730886555387b95a995f9f60c1f7  apps/cms/src/migrations/20261217_231435_baseline.json
3967f040627bedfa66f5a686b2c4d61a59a2c83a5596d28a72c55f7298dc7540  apps/cms/src/migrations/20261217_231435_baseline.ts
50ea733d02c383c18e0b47442d02a4aae560085255cfa3da8f57aacd34f4dea3  apps/cms/src/migrations/20261221_003606_upgrade_payload.json
e9679cfd63c6ec01d8bf10626435565a88899464f14da694dd7486573eea2f0e  apps/cms/src/migrations/20261221_003606_upgrade_payload.ts
798501e391d7ba232c8d555341ac3c14e040aaa53573fd4bd3dd7af18390546a  apps/cms/src/migrations/index.ts
```

## Локальные результаты

- Чистая копия без рабочих env, Node 24, Yarn 1, frozen lockfile. ESLint и TypeScript для web и CMS, 2 теста стилей, дизайн, 26 интеграционных тестов Payload, build:web прошли. Два High в parse5 8.0.0 устранены объединением совместимых диапазонов на 8.1.1. Повторный audit --groups dependencies дал 9 Low и 19 Moderate, без High и Critical.
- Временная PostgreSQL 16 на tmpfs приняла обе миграции и повтор без начальных реквизитов. Две записи истории и один администратор. Дополнительный Playwright CMS вне release.yml дал один успех, один сбой на английском Dashboard и два пропуска. Только во временной копии заменены Dashboard и Users на Панель и Пользователи, прошли 4 из 4.
- Chromium 1280 и 390 px с имитацией Make Smeta прошёл. API page-leads и leads сохранён. Compose использует http://cms:3000 и http://smeta-manager:3000. Общий Caddy обслуживает 4stage.ru, www.4stage.ru, cms.4stage.ru и smeta.4stage.ru по плану Infra. Живые Caddy и Manager не запускались.
- Prettier для workflow и отчёта, actionlint и bash -n. Тесты scripts/test-images.sh со стабом Docker проверяют отказ для push, PR, другой ветки, неверного регистра, отсутствия защиты, другого репозитория, отсутствующих переменных, выключенного publish, неверного домена и несовпадения SHA. Проверены успешный допуск и три команды сборки.
- scripts/test-release.sh проверяет активацию, отказ отката при несовместимости, некорректные digest и домен, состав и порчу архива. Пять файлов сверены побайтно, значения секретов в Compose представлены ссылками на переменные. В release.env только три синтетических digest с именами и домен. Синтетический ZIP проверен через check_bundle из select_release.py с контрактом в памяти, неверная независимая сумма отклонена. Удалённое происхождение артефакта не проверялось.
- Docker Desktop показал 0 доступных байт на разделе 58,4 ГБ. Образы не собирались, очистка не выполнялась. Обязательна проверка images в CI, затем проверка платформы, OCI, видимости и digest после согласования. Запуски Actions, публикация, изменения настроек и других репозиториев не выполнялись.
