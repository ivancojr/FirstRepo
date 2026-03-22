FROM node:20-alpine
RUN apk add --no-cache postgresql16-client
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY dist/ ./dist/
COPY src/db/migrations/ ./dist/db/migrations/
CMD ["node", "dist/index.js"]
