# Sync Server
# STAGE 1

FROM node:16-alpine as build-stage

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY tsconfig.json ./

COPY ./src ./src

RUN npm run build

# STAGE 2

FROM node:16-alpine AS serve-stage

WORKDIR /app

# Install required system dependencies
RUN apk add --no-cache \
    bash \
    curl \
    netcat-openbsd \
    && rm -rf /var/cache/apk/*

COPY package*.json entrypoint.sh ./

RUN npm install --only=production && chmod +x entrypoint.sh

COPY --from=build-stage /app/dist ./dist
COPY --from=build-stage /app/tsconfig.json ./

# Create logs directory
RUN mkdir -p logs

ENTRYPOINT /app/entrypoint.sh

# METADATA #

EXPOSE 8080

# Trigger Workflow #
