# Summary job
FROM node:12-alpine

WORKDIR /app

COPY package*.json .

RUN npm install

COPY ./index.js .

CMD ["node", "/app/index.js"]



