#!/bin/bash
# build-and-push.sh

# Set your Docker Hub username
DOCKERHUB_NAMESPACE="letra003"

# Build and push migration image
docker build -f ./backend/Dockerfile.migration -t $DOCKERHUB_NAMESPACE/your-backend-migration:latest ./backend
docker push $DOCKERHUB_NAMESPACE/your-backend-migration:latest

# Build and push microservice images
docker build -f ./backend/apps/users/Dockerfile -t $DOCKERHUB_NAMESPACE/users:latest ./backend
docker build -f ./backend/apps/auth/Dockerfile -t $DOCKERHUB_NAMESPACE/auth:latest ./backend
docker build -f ./backend/apps/contacts/Dockerfile -t $DOCKERHUB_NAMESPACE/contacts:latest ./backend
docker build -f ./backend/apps/messages/Dockerfile -t $DOCKERHUB_NAMESPACE/messages:latest ./backend
docker build -f ./backend/apps/gateway/Dockerfile -t $DOCKERHUB_NAMESPACE/gateway:latest ./backend
docker build -t $DOCKERHUB_NAMESPACE/frontend:latest ./frontend

# Push all images
docker push $DOCKERHUB_NAMESPACE/users:latest
docker push $DOCKERHUB_NAMESPACE/auth:latest
docker push $DOCKERHUB_NAMESPACE/contacts:latest
docker push $DOCKERHUB_NAMESPACE/messages:latest
docker push $DOCKERHUB_NAMESPACE/gateway:latest
docker push $DOCKERHUB_NAMESPACE/frontend:latest