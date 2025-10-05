#!/bin/bash
export GCE_PEM_FILE_PATH=./agisit-chat-28-13099ccf7836.json
export GCE_PROJECT=$(jq -r '.project_id' $GCE_PEM_FILE_PATH)
export GCE_EMAIL=$(jq -r '.client_email' $GCE_PEM_FILE_PATH)
gcloud config set project $GCE_PROJECT
