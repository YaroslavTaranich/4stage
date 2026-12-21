# Build from the workspace root. Storybook is deliberately outside the build.
ARG NODE_IMAGE=node:24-slim
FROM ${NODE_IMAGE} AS dependencies
WORKDIR /workspace
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json yarn.lock ./
COPY apps/cms/package.json apps/cms/
COPY apps/web/package.json apps/web/
COPY packages/ui/package.json packages/ui/
COPY packages/widgets/package.json packages/widgets/
RUN yarn install --frozen-lockfile --non-interactive --network-timeout 120000

FROM dependencies AS web-build
COPY .eslintrc.cjs .eslintignore ./
COPY apps/web apps/web
COPY packages packages
ARG PAYLOAD_PUBLIC_URL
RUN test -n "$PAYLOAD_PUBLIC_URL" && WEB_STANDALONE=1 yarn build:web

FROM dependencies AS cms-build
COPY apps/cms apps/cms
RUN CMS_WORKSPACE=1 CMS_STANDALONE=1 PAYLOAD_SECRET=build-only yarn build:cms

# Compose and the release workflow use this target for migrations and fixtures.
FROM ${NODE_IMAGE} AS cms-source
WORKDIR /workspace/apps/cms
ENV NEXT_TELEMETRY_DISABLED=1
COPY apps/cms/package.json yarn.lock ./
RUN --mount=type=cache,target=/usr/local/share/.cache/yarn \
    yarn install --production --frozen-lockfile --non-interactive --network-timeout 120000
COPY apps/cms ./
USER node

FROM ${NODE_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
USER node
EXPOSE 3000

FROM runtime AS web
COPY --from=web-build --chown=node:node /workspace/apps/web/.next/standalone ./
COPY --from=web-build --chown=node:node /workspace/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build --chown=node:node /workspace/apps/web/public ./apps/web/public
CMD ["node", "apps/web/server.js"]

FROM runtime AS cms
COPY --from=cms-build --chown=node:node /workspace/apps/cms/.next/standalone ./
COPY --from=cms-build --chown=node:node /workspace/apps/cms/.next/static ./apps/cms/.next/static
CMD ["node", "apps/cms/server.js"]
