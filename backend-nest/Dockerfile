# syntax=docker/dockerfile:1.7

FROM node:24-alpine AS backend-deps
WORKDIR /app/backend-nest
COPY backend-nest/package.json backend-nest/package-lock.json ./
RUN npm ci

FROM node:24-alpine AS frontend-deps
WORKDIR /app/frontend/AIKanbanBoard-vue
COPY frontend/AIKanbanBoard-vue/package.json frontend/AIKanbanBoard-vue/package-lock.json ./
RUN npm ci

FROM frontend-deps AS frontend-builder
WORKDIR /app/frontend/AIKanbanBoard-vue
COPY frontend/AIKanbanBoard-vue/ ./
RUN npm run build

FROM backend-deps AS backend-builder
WORKDIR /app/backend-nest
COPY backend-nest/ ./
RUN npm run build

FROM node:24-alpine AS runtime
WORKDIR /app/backend-nest

ENV NODE_ENV=production
ENV PORT=5051
ENV FRONTEND_DIST_DIR=/app/frontend-dist

COPY backend-nest/package.json backend-nest/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=backend-builder /app/backend-nest/dist ./dist
COPY --from=frontend-builder /app/frontend/AIKanbanBoard-vue/dist /app/frontend-dist

EXPOSE 5051

CMD ["node", "dist/main"]
