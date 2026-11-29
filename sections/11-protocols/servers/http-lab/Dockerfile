FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.mjs ./
ENV PORT=18201
EXPOSE 18201
USER node
CMD ["node", "server.mjs"]
