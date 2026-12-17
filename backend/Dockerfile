FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
EXPOSE 3001

# Runs the REST/WebSocket API and the oracle loop in one container.
CMD ["npm", "run", "dev:all"]
