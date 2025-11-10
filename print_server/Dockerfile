#  Print server
# STAGE 1

FROM node:16-alpine as build-stage

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY ./tsconfig.json  ./

COPY ./src ./src

RUN npm run build

# STAGE 2

FROM ghcr.io/puppeteer/puppeteer:16.1.0 as serve-stage

USER root

WORKDIR /home/pptruser

COPY entrypoint.sh ./

RUN npm install bcryptjs@^2.4.3 cookie-parser@^1.4.5 cors@^2.8.5 crypto-js@^4.1.1 dotenv@^10.0.0 express@^5.0.0-alpha.8 isomorphic-fetch@^3.0.0 jdenticon@^3.1.1 joi@^17.4.2 jsonwebtoken@^8.5.1 mongoose@^5.13.5 morgan@^1.10.0 multer@^1.4.3 nanoid@^3.1.23 redis@^3.1.2 \
    && chmod +x entrypoint.sh

COPY --from=build-stage /app/dist ./

ENTRYPOINT /home/pptruser/entrypoint.sh

# METADATA #

EXPOSE 8080

# Trigger Workflow
