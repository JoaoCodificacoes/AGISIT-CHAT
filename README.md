# AGISIT Chat (agisit25-g28)

## Overview
AGISIT Chat is a microservices-based chat application. The backend is a NestJS monorepo with separate services for users, auth, contacts, messages, groups, and a gateway. Data is stored per-service in PostgreSQL databases via Prisma. Redis is used for messaging/broker and socket events. A Next.js frontend provides the UI. Docker Compose orchestrates all services locally, and Prometheus is included for basic metrics.

## Stack
- Language: TypeScript
- Backend: NestJS (monorepo: users, auth, contacts, messages, groups, gateway)
- Database: PostgreSQL (dbs for users, contacts, messages, groups)
- ORM: Prisma 
- Cache/Queue: Redis 
- Frontend: Next.js + React (TypeScript)
- Observability: Prometheus and Grafana
- Container/Orchestration: Docker, Docker Compose, Kubernetes

## Requirements
- Docker Desktop

## Environment Variables

### **In Backend (for local development)**

```
DATABASE_URL_USERS  
DATABASE_URL_CONTACTS  
DATABASE_URL_MESSAGES  
DATABASE_URL_GROUPS
```

---

### **In Repo Root (for Docker setup)**

#### Users DB
```
USERS_DB_USER  
USERS_DB_PASSWORD  
USERS_DB_NAME  
USERS_DB_HOST  
USERS_DB_PORT
```

#### Contacts DB
```
CONTACTS_DB_USER  
CONTACTS_DB_PASSWORD  
CONTACTS_DB_NAME  
CONTACTS_DB_HOST  
CONTACTS_DB_PORT
```

#### Messages DB
```
MESSAGES_DB_USER  
MESSAGES_DB_PASSWORD  
MESSAGES_DB_NAME  
MESSAGES_DB_HOST  
MESSAGES_DB_PORT
```

#### Auth DB
```
AUTH_DB_USER  
AUTH_DB_PASSWORD  
AUTH_DB_NAME  
AUTH_DB_HOST  
AUTH_DB_PORT
```

#### Groups DB
```
GROUPS_DB_USER  
GROUPS_DB_PASSWORD  
GROUPS_DB_NAME  
GROUPS_DB_HOST  
GROUPS_DB_PORT
```

#### Database URLs
```
DATABASE_URL_USERS  
DATABASE_URL_CONTACTS  
DATABASE_URL_MESSAGES  
DATABASE_URL_GROUPS
```

#### General
```
DB_HOST  
GATEWAY_PORT  
FRONTEND_PORT  
METRICS_PORT  
JWT_SECRET  
JWT_EXPIRES_IN  
NEXT_PUBLIC_API_BASE  
REDIS_HOST  
REDIS_PORT
```

## Diagram

https://drive.google.com/file/d/1qP0s3yZqEBMoYaVR-kN0jm50M3h3bWuS/view?usp=drive_link
## Setup and Run (Docker Compose)

1. Create a `.env` file at the repo root with the environment variables listed above.

2. Build and start all services:

```bash
docker compose up -d --build

```
> **Note:** If there are any schema changes after this, run:
>
```bash
npm run prisma:migrate:all
```

3. Wait for containers to become healthy.  
   The migration service (`migration`) is included to handle Prisma migrations at startup.

4. Open the frontend in your browser:

```
Frontend: http://localhost:3000
```




## Local development (without Docker)
### Backend (from backend/):

    - npm install
      - Ensure per-service DATABASE_URL_* are set (pointing to your local Postgres instances)
      - Generate Prisma clients as needed, per service:
        - npm run prisma:users
        - npm run prisma:contacts
        - npm run prisma:messages
        - npm run prisma:groups
      - Build all libs and services:
        - npm run build
      - Run individual services (watch mode available with :dev variants):
        - npm run start:users:dev
        - npm run start:auth:dev
        - npm run start:contacts:dev
        - npm run start:messages:dev
        - npm run start:gateway:dev
        - npm run start:groups:dev
      - Or run all in parallel (dev):
        - npm run start:all

### Frontend (from frontend/):

    - npm install
    - npm run dev

## Scripts
**Check the [`package.json`](https://docs.npmjs.com/cli/v10/configuring-npm/package-json) files in each service for additional scripts:**

- [backend/package.json](./backend/package.json)
- [frontend/package.json](./frontend/package.json)

## Deployment on Kubernetes
Firstly we need to push current docker images to a registry by running
```bash
./build-and-push-to-docker-hub.sh
```
- [Kubernetes setup](infra/Setup.md)

## Metrics:
After Starting the Services  prometheus dashboard is acessible on :
- http://localhost:9090

And all the individual services scrapes on :
- Users metrics → http://localhost:4001/metrics
- Contacts metrics → http://localhost:4002/metrics
- Messages metrics → http://localhost:4003/metrics
- Auth metrics → http://localhost:4004/metrics

## Advanced Components
1. [X] Deploy the developed microservice application with persistent state using self-hosted storage and or databases. With this feature, you should be able to shutdown the entire infrastructure and later turn it back on without loosing any application state
## Visuals
Depending on what you are making, it can be a good idea to include screenshots or even a video (you'll frequently see GIFs rather than actual videos). Tools like ttygif can help, but check out Asciinema for a more sophisticated method.




