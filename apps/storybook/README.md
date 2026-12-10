# Дизайн-система 4stage

Из корня репозитория запустите `yarn storybook`. Каталог откроется на [localhost:6006](http://localhost:6006).

- `yarn check:design` сверяет названия блоков с Payload и проверяет использование CSS-токенов.
- `yarn check:design --write-labels` обновляет метаданные виджетов после переименования блока в Payload.
- `yarn workspace @4stage/storybook typecheck` проверяет типы историй и конфигурации.
- `yarn build:storybook` собирает статический каталог в `apps/storybook/storybook-static`.

Для первой публикации в настройках репозитория GitHub выберите **Pages → Build and deployment → GitHub Actions**. Workflow Storybook проверяет pull request и публикует статику из основной ветки. Он использует относительные пути для ресурсов, поэтому каталог работает под `/4stage/`.

Перед сборкой CI запускает ESLint для сайта и CMS, TypeScript для сайта, CMS и Storybook, проверку токенов и интеграционные тесты Payload. Команда `bash scripts/test-payload-ci.sh` также работает локально при запущенном Docker. Она поднимает временный PostgreSQL, генерирует пароль базы и `PAYLOAD_SECRET` на один прогон и удаляет контейнер по завершении.

Примеры форм используют заглушки, а компоненты и CSS-токены импортируются из тех же пакетов, что и на сайте. Сценарий «Форма по комплекту» остаётся частью действующего сайта и Payload до завершения миграции заявок.

[Workflow](../../.github/workflows/storybook.yml) · [План](../../docs/storybook-plan.md)
