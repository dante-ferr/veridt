FROM mcr.microsoft.com/playwright:v1.49.1-jammy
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
RUN npm ci
COPY packages packages
COPY services/capture-video-worker services/capture-video-worker
RUN npm run build -w packages/events \
  && npm run build -w packages/auth \
  && npm run build -w services/capture-video-worker
ENV NODE_ENV=production
EXPOSE 3010
WORKDIR /app/services/capture-video-worker
USER pwuser
CMD ["node", "dist/main.js"]
