# agisit25-g28
## HOW TO RUN WITH DOCKER PROD

you might have to init migrations  i forgot the commands but something like this then something else

ALSO IF U CHANGE SCHEMA DO THIS THEN COMMIT

```bash
npm run prisma:migrate:all
npm run prisma:reset:all
```

```bash
docker compose down -v
docker compose build
docker compose up
```

First time mgmt
```bash
docker build -t mgmt .
docker run --rm --name mgmt --hostname mgmt -v "$(pwd):/root" -d mgmt
```

```bash
docker exec -it mgmt bash
```
Inside MGMT:
- If no key
```bash
 ssh-keygen -t rsa -b 2048
```

- Terraform:
```bash
terraform init
terraform plan
terraform apply
```
DONT FORGET TO TERRAFORM DESTROY AFTER!!!!!!!!!!

- From terraform output do:
```bash
cat >> /etc/hosts << EOF
34.12.28.247 master
34.147.6.101 worker1
34.90.31.114 worker2
34.147.76.104 worker3
EOF
```
- You may need this (not sure if it correct to do):
```bash
export ANSIBLE_SSH_CONTROL_PATH=none
export ANSIBLE_HOST_KEY_CHECKING=False
```

```bash
export ANSIBLE_CONFIG=ansible.cfg
```

```bash
ansible-playbook ansible-gcp-configure-nodes.yml 
ansible-playbook ansible-k8s-install.yml
ansible-playbook ansible-create-cluster.yml
ansible-playbook ansible-workers-join.yml
ansible-playbook ansible-start-deployment.yml
```

GET SV port
```bash
sudo kubectl get services -n ingress-nginx
 ```

 After login in https://www.duckdns.org/domains create a domain called  agisit-g28 annd change current_ip to onne of the nodes ips. 
Then you can accees the app on http://agisit-g28.duckdns.org.duckdns.org:SVPORT

- If agisit-g28 domain is occupied you need to change it in deployment.yaml.

- Dont forget to delete the domain after so other people in the group can use it without changing the deployment.yaml

To see prometheus dashboard first do on master


```bash
sudo kubectl get services
 ```
Then check the port of prometheus and acess
http://agisit-g28.duckdns.org.duckdns.org:PROMETHEUS_PORT


## HOW TO RUN ONLY LOCALLY FOR NOW  // PROBABLY WRONG SETUP

**DB:**
docker still works
```bash
   docker-compose up -d db
```
**Frontend:**
```bash
  cd frontend
  npm install
  npm run build
  npm run dev
```
**Backend:**

If changes to Schema or first time do
```bash
  npm install
cd backend/
npm run prisma:migrate:all
```
else 


```bash
  npm install
  npm run build
  npm run prisma:all
  npm run start:all
  npm run prisma:migrate:all
```
### Metrics:

#### Docker:
After Starting the Services  prometheus dashboard is acessible on :
- http://localhost:9090

And all the individual services scrapes on :
- Users metrics → http://localhost:4001/metrics
- Contacts metrics → http://localhost:4002/metrics
- Messages metrics → http://localhost:4003/metrics
- Auth metrics → http://localhost:4004/metrics


### FOR INDEPENDENT logs and stuff

Open 6 terminals (one per service) and follow these steps 


1. Build
```bash
  npm run build
```

2. Users microservice
```bash
   npm run start:users
```

3. Auth microservice
```bash
   npm run start:auth
```

4. Contacts microservice
```bash
   npm run start:contacts
```
5. Messages microservice
```bash
   npm run start:messages
```

6. Gateway
```bash
   npm run start:gateway
```

## Run With Docker (Default Approach)

**Prerequisites:**
- Docker Desktop running
- Verify `.env` file exists in repository root with these values (defaults are fine for local):
  - POSTGRES_USER=app
  - POSTGRES_PASSWORD=app
  - POSTGRES_DB=app
  - JWT_SECRET=devsecret_change_me
  - JWT_EXPIRES_IN=15m
  - PORT=3001

### **First-Time Setup:**

#### 1. Build and start all containers
```bash
docker compose up -d --build
```

#### 2. Wait 30 seconds for PostgreSQL to fully start, then run:
```bash
docker compose exec backend npx prisma migrate dev --name [nome]
```

### After First-Time Setup:

#### 1. Just start all services:
```bash
docker compose up -d
```
#### 2.If you change prisma/schema.prisma:
```bash
docker compose exec backend npx prisma migrate dev --name [nome]
```

#### 3. Open the apps:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001


### Useful commands:
-  View backend logs
```bash
docker compose logs -f backend
```

-  View database logs
```bash
docker compose logs -f db
```

- Stop and remove containers
```bash
docker compose down
```

-  Stop containers but keep data
```bash
docker compose stop
```

## Local Development (Without Docker)
**Prerequisites:**
- Node.js 20+
- PostgresSQL instance running locally
- Backend .env file with:
    - DATABASE_URL="postgresql://username:password@localhost:5432/your-db-name"
    - JWT_SECRET=devsecret_change_me
    - JWT_EXPIRES_IN=15m
    - PORT=3001


### Backend Setup:
####  From `backend/` directory:
```bash
npm install
```
- Ensure .env (or env vars) include DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, PORT

```bash
- npx prisma migrate dev --name init
- npx prisma generate
```
- Start backend:
    - for development with hot reload:
    - ```bash
      npm run start:dev
    
    - for production build:
    - ```bash
      npm run build && npm start
    
---

## Getting started

To make it easy for you to get started with GitLab, here's a list of recommended next steps.

Already a pro? Just edit this README.md and make it your own. Want to make it easy? [Use the template at the bottom](#editing-this-readme)!

## Add your files

- [ ] [Create](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#create-a-file) or [upload](https://docs.gitlab.com/ee/user/project/repository/web_editor.html#upload-a-file) files
- [ ] [Add files using the command line](https://docs.gitlab.com/ee/gitlab-basics/add-file.html#add-a-file-using-the-command-line) or push an existing Git repository with the following command:

```
cd existing_repo
git remote add origin https://gitlab.rnl.tecnico.ulisboa.pt/agisit/agisit25-g28.git
git branch -M master
git push -uf origin master
```

## Integrate with your tools

- [ ] [Set up project integrations](https://gitlab.rnl.tecnico.ulisboa.pt/agisit/agisit25-g28/-/settings/integrations)

## Collaborate with your team

- [ ] [Invite team members and collaborators](https://docs.gitlab.com/ee/user/project/members/)
- [ ] [Create a new merge request](https://docs.gitlab.com/ee/user/project/merge_requests/creating_merge_requests.html)
- [ ] [Automatically close issues from merge requests](https://docs.gitlab.com/ee/user/project/issues/managing_issues.html#closing-issues-automatically)
- [ ] [Enable merge request approvals](https://docs.gitlab.com/ee/user/project/merge_requests/approvals/)
- [ ] [Set auto-merge](https://docs.gitlab.com/ee/user/project/merge_requests/merge_when_pipeline_succeeds.html)

## Test and Deploy

Use the built-in continuous integration in GitLab.

- [ ] [Get started with GitLab CI/CD](https://docs.gitlab.com/ee/ci/quick_start/index.html)
- [ ] [Analyze your code for known vulnerabilities with Static Application Security Testing (SAST)](https://docs.gitlab.com/ee/user/application_security/sast/)
- [ ] [Deploy to Kubernetes, Amazon EC2, or Amazon ECS using Auto Deploy](https://docs.gitlab.com/ee/topics/autodevops/requirements.html)
- [ ] [Use pull-based deployments for improved Kubernetes management](https://docs.gitlab.com/ee/user/clusters/agent/)
- [ ] [Set up protected environments](https://docs.gitlab.com/ee/ci/environments/protected_environments.html)

***

# Editing this README

When you're ready to make this README your own, just edit this file and use the handy template below (or feel free to structure it however you want - this is just a starting point!). Thanks to [makeareadme.com](https://www.makeareadme.com/) for this template.

## Suggestions for a good README

Every project is different, so consider which of these sections apply to yours. The sections used in the template are suggestions for most open source projects. Also keep in mind that while a README can be too long and detailed, too long is better than too short. If you think your README is too long, consider utilizing another form of documentation rather than cutting out information.

## Name
AGISIT CHAT

## Description
Let people know what your project can do specifically. Provide context and add a link to any reference visitors might be unfamiliar with. A list of Features or a Background subsection can also be added here. If there are alternatives to your project, this is a good place to list differentiating factors.

## Badges
On some READMEs, you may see small images that convey metadata, such as whether or not all the tests are passing for the project. You can use Shields to add some to your README. Many services also have instructions for adding a badge.

## Visuals
Depending on what you are making, it can be a good idea to include screenshots or even a video (you'll frequently see GIFs rather than actual videos). Tools like ttygif can help, but check out Asciinema for a more sophisticated method.

## Installation
Within a particular ecosystem, there may be a common way of installing things, such as using Yarn, NuGet, or Homebrew. However, consider the possibility that whoever is reading your README is a novice and would like more guidance. Listing specific steps helps remove ambiguity and gets people to using your project as quickly as possible. If it only runs in a specific context like a particular programming language version or operating system or has dependencies that have to be installed manually, also add a Requirements subsection.

## Usage
Use examples liberally, and show the expected output if you can. It's helpful to have inline the smallest example of usage that you can demonstrate, while providing links to more sophisticated examples if they are too long to reasonably include in the README.

## Support
Tell people where they can go to for help. It can be any combination of an issue tracker, a chat room, an email address, etc.

## Roadmap
If you have ideas for releases in the future, it is a good idea to list them in the README.

## Contributing
State if you are open to contributions and what your requirements are for accepting them.

For people who want to make changes to your project, it's helpful to have some documentation on how to get started. Perhaps there is a script that they should run or some environment variables that they need to set. Make these steps explicit. These instructions could also be useful to your future self.

You can also document commands to lint the code or run tests. These steps help to ensure high code quality and reduce the likelihood that the changes inadvertently break something. Having instructions for running tests is especially helpful if it requires external setup, such as starting a Selenium server for testing in a browser.

## Authors and acknowledgment
Show your appreciation to those who have contributed to the project.

## License
For open source projects, say how it is licensed.

## Project status
If you have run out of energy or time for your project, put a note at the top of the README saying that development has slowed down or stopped completely. Someone may choose to fork your project or volunteer to step in as a maintainer or owner, allowing your project to keep going. You can also make an explicit request for maintainers.

# AGISIT Chat

- Backend: Node.js, NestJS, TypeScript, Prisma, PostgreSQL
- Frontend: React + Next.js (TypeScript)
- Auth: Email/password with bcrypt hashing and JWT access token
- Dev/Run: Docker Compose (db, backend, frontend)

## Quick start (Docker)

Prereqs:
- Docker Desktop
- Ports free: 3000 (frontend), 3001 (backend), 5432 (Postgres)

Steps:
1) From the repo root, copy/edit .env if needed (defaults are fine for local):
   - POSTGRES_USER=app
   - POSTGRES_PASSWORD=app
   - POSTGRES_DB=app
   - JWT_SECRET=devsecret_change_me
   - JWT_EXPIRES_IN=15m
   - PORT=3001
2) Build and start:
   - docker compose up -d --build
3) Open:
   - Frontend: http://localhost:3000
   - Backend (optional test): http://localhost:3001/auth/me (requires Authorization header)

If migrations are not applied the first time, run:
- docker compose exec backend npx prisma migrate deploy

## API (minimal)
- POST /auth/register { email, password }
- POST /auth/login { email, password } -> { access_token }
- GET /auth/me (Authorization: Bearer <token>)
- GET /contacts (Authorization: Bearer <token>) -> list your contacts
- POST /contacts { email } (Authorization: Bearer <token>) -> add a contact

## Frontend (minimal)
Pages:
- /register — create an account
- /login — obtain a JWT (stored in sessionStorage for demo)

## Local development (without Docker)
You can also run each service locally (requires Node.js 20+, Postgres accessible and DATABASE_URL configured).

Backend (from backend/):
- npm install
- Copy .env values; set DATABASE_URL to your Postgres instance
- npx prisma generate
- npm run build && npm start

Frontend (from frontend/):
- npm install
- npm run dev
- Set NEXT_PUBLIC_API_BASE=http://localhost:3001 if needed

## Running unit tests (backend)
We use Jest for unit tests in the backend.

From backend/:
- npm install
- npm test            # run once
- npm run test:watch  # watch mode
- npm run test:cov    # coverage report


## Notes



