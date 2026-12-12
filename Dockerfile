FROM node:22-bookworm-slim AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm \
    npm install -g npm@10.9.8 --ignore-scripts --fetch-timeout=45000 && \
    npm ci --ignore-scripts --no-audit --no-fund --prefer-offline --fetch-timeout=60000

FROM deps AS test
COPY . .
CMD ["sh","-c","npm run typecheck && npm run lint && npm test"]

FROM test AS build
ARG PORTFOLIO_ORIGIN=http://127.0.0.1:3000
ENV DOCKER_BUILD=1
RUN npm run build

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node","server.js"]
