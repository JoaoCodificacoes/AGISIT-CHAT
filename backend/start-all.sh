#!/bin/bash
# start-all.sh
# This script generates Prisma clients, builds, and starts all NestJS microservices in order.

# Exit on any error
set -e

echo "Generating Prisma clients..."
npx prisma generate --schema=apps/users/prisma/schema.prisma
npx prisma generate --schema=apps/auth/prisma/schema.prisma
npx prisma generate --schema=apps/contacts/prisma/schema.prisma
npx prisma generate --schema=apps/messages/prisma/schema.prisma

echo "Building shared library and services..."
npm run build

echo "Starting microservices in order..."
# Users
npm run start:users &
USERS_PID=$!
sleep 3 # wait a few seconds for it to start

# Auth
npm run start:auth &
AUTH_PID=$!
sleep 3

# Contacts
npm run start:contacts &
CONTACTS_PID=$!
sleep 3

# Messages
npm run start:messages &
MESSAGES_PID=$!
sleep 3

# Gateway
npm run start:gateway &
GATEWAY_PID=$!
sleep 3

echo "All microservices started!"
echo "PIDs: USERS=$USERS_PID AUTH=$AUTH_PID CONTACTS=$CONTACTS_PID MESSAGES=$MESSAGES_PID GATEWAY=$GATEWAY_PID"

# Wait for all processes
wait
