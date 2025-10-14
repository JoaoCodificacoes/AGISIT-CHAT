#!/bin/bash
# build-and-push.sh

# Set your Docker Hub repository
DOCKERHUB_REPO="joaocodificacao/agisit-28"

# Build and push migration image
docker build -f ./backend/Dockerfile.migration -t $DOCKERHUB_REPO:migration ./backend
docker push $DOCKERHUB_REPO:migration

# Build and push microservice images
docker build -f ./backend/apps/users/Dockerfile -t $DOCKERHUB_REPO:users ./backend
docker build -f ./backend/apps/auth/Dockerfile -t $DOCKERHUB_REPO:auth ./backend
docker build -f ./backend/apps/contacts/Dockerfile -t $DOCKERHUB_REPO:contacts ./backend
docker build -f ./backend/apps/messages/Dockerfile -t $DOCKERHUB_REPO:messages ./backend
docker build -f ./backend/apps/gateway/Dockerfile -t $DOCKERHUB_REPO:gateway ./backend
docker build -f ./backend/apps/groups/Dockerfile -t $DOCKERHUB_REPO:groups ./backend
docker build -t $DOCKERHUB_REPO:frontend ./frontend

# Push all images
docker push $DOCKERHUB_REPO:users
docker push $DOCKERHUB_REPO:auth
docker push $DOCKERHUB_REPO:contacts
docker push $DOCKERHUB_REPO:messages
docker push $DOCKERHUB_REPO:gateway
docker push $DOCKERHUB_REPO:frontend
docker push $DOCKERHUB_REPO:groups