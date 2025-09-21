#!/bin/sh
set -e

echo "Running database migrations..."
npx prisma migrate deploy

echo "Starting NestJS app..."
exec node dist/main.js
