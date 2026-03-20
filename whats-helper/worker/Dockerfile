FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
COPY src/db/migrations/ ./dist/db/migrations/
CMD ["node", "dist/index.js"]
