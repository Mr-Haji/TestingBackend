#!/bin/bash

# MongoDB to Supabase Sync Service Entrypoint

set -e

echo "🚀 Starting MongoDB to Supabase Sync Service..."

# Wait for dependencies to be ready
echo "⏳ Waiting for dependencies..."

# Wait for MongoDB to be ready (if MONGO_HOST is provided)
if [ -n "${MONGO_HOST}" ]; then
  until nc -z ${MONGO_HOST} ${MONGO_PORT:-27017}; do
    echo "Waiting for MongoDB at ${MONGO_HOST}:${MONGO_PORT:-27017}..."
    sleep 2
  done
  echo "✅ MongoDB is ready"
fi

# Health check function
health_check() {
  echo "🔍 Running health check..."
  node -r tsconfig-paths/register dist/index.js health
}

# Main sync function
run_sync() {
  echo "🔄 Starting sync process..."
  if [ "$1" = "sync" ] && [ -n "$2" ]; then
    echo "📊 Syncing collection: $2"
    node -r tsconfig-paths/register dist/index.js sync "$2"
  else
    echo "📊 Running full sync"
    node -r tsconfig-paths/register dist/index.js
  fi
}

# Handle different commands
case "${1:-sync}" in
  "health")
    health_check
    ;;
  "sync")
    run_sync "$@"
    ;;
  *)
    echo "📊 Running full sync (default)"
    node -r tsconfig-paths/register dist/index.js
    ;;
esac

echo "✅ Sync service completed"
