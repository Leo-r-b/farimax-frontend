FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY vite.config.ts ./
COPY tsconfig.json ./
COPY index.html ./
COPY tailwind.config.js ./
COPY postcss.config.js ./
COPY src/ ./src/

USER node

EXPOSE 3000

CMD ["npx", "vite", "--host", "0.0.0.0"]