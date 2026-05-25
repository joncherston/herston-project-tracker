FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev --ignore-scripts
COPY server.js ./
COPY public ./public
RUN mkdir -p /app/data
EXPOSE 3000
ENV NODE_ENV=production PORT=3000
CMD ["node", "server.js"]

