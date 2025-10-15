# ---------- Base Stage ----------
FROM node:20-alpine AS base
WORKDIR /backend
# Install dependencies
COPY package*.json ./
RUN npm ci

# ---------- Libs Build Stage ----------
FROM base AS libs-builder
WORKDIR /backend

# Copy shared libraries and build them once
COPY tsconfig.json ./tsconfig.json
COPY libs ./libs
COPY nest-cli.json ./nest-cli.json
RUN npm run build:common

# ---------- Service Build Stage ----------
FROM base AS builder
WORKDIR /backend

COPY package*.json ./
RUN npm ci


COPY --from=libs-builder /backend/dist/libs ./dist/libs



COPY apps/messages ./apps/messages
COPY nest-cli.json ./nest-cli.json
COPY tsconfig.json ./tsconfig.json

RUN npm run prisma:messages

RUN npm run build:messages


# ---------- Runtime Stage ----------
FROM node:20-alpine AS runner
WORKDIR /backend

COPY package*.json ./
RUN npm ci --only=production


# Copy compiled service and prebuilt libs
COPY --from=builder backend/dist ./dist
COPY --from=builder /backend/node_modules/@prisma-messages/client ./node_modules/@prisma-messages/client

CMD ["node", "dist/apps/messages/main.js"]
