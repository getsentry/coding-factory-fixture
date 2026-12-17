FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
RUN --mount=type=cache,id=books-fixture-npm,target=/root/.npm npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node src ./src
ARG RELEASE
RUN test -n "$RELEASE"
ENV SENTRY_RELEASE=$RELEASE
USER node
ENTRYPOINT ["node","src/server.ts"]
