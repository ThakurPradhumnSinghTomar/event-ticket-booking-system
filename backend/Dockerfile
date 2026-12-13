# syntax=docker/dockerfile:1

# ---- build: compile TypeScript, with dev dependencies ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma7.config.ts tsconfig.json ./
# The Prisma config reads DIRECT_URL, but generating the client never connects.
RUN DIRECT_URL=build npx prisma generate --config prisma7.config.ts

COPY src ./src
RUN npm run build

# ---- runtime: production dependencies and compiled output only ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY --from=build --chown=node:node /app/dist ./dist

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Configuration (DATABASE_URL, DIRECT_URL, JWT_SECRET, ...) comes from the
# environment at run time; nothing secret is baked into the image.
CMD ["node", "dist/server.js"]
