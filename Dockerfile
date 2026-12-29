FROM node:24.12.0-bookworm-slim AS backend
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build
COPY frontend/data/products.json /app/catalog.json
ENV CATALOG_FILE=/app/catalog.json
ENV PORT=4070
USER node
CMD ["sh", "-c", "node scripts/migrate.mjs && exec node dist/main.js"]

FROM node:24.12.0-bookworm-slim AS frontend
ENV API_ORIGIN=http://backend:4070
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build && chown -R node:node .next
USER node
CMD ["npm", "start"]



