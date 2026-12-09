FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/events/package.json packages/events/
COPY packages/auth/package.json packages/auth/
COPY services/identity/package.json services/identity/
COPY services/notification/package.json services/notification/
COPY services/payments/package.json services/payments/
COPY services/capture/package.json services/capture/
COPY services/capture-video-worker/package.json services/capture-video-worker/
COPY services/capture-screenshot-worker/package.json services/capture-screenshot-worker/
COPY services/records/package.json services/records/
COPY gateway/package.json gateway/
COPY web/package.json web/
RUN npm install -g npm@12.2.1 && npm ci
COPY web web
RUN npm run build -w web

FROM nginx:1.27-alpine
COPY --from=build /app/web/dist /usr/share/nginx/html
COPY infra/web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
