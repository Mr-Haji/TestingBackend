# Websocket server
# STAGE 1

FROM node:12-alpine as build-stage

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY ./tsconfig.json  ./

COPY ./src ./src

RUN npm run build

# STAGE 2

FROM node:12-alpine as serve-stage

WORKDIR /app

COPY package*.json entrypoint.sh ./

RUN npm install --only=production && chmod +x entrypoint.sh

COPY --from=build-stage /app/dist ./

ENTRYPOINT /app/entrypoint.sh

# METADATA #

EXPOSE 8080

# Trigger Workflow