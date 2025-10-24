# Deployment of AGISIT CHAT in a Self Hosted Kubernetes cluster


Firstly, we have to create a new container with the `mgmt` image. This container will be used to run the Terraform commands.
```bash
docker build -t mgmt .
docker run --rm --name mgmt --hostname mgmt -v "$(pwd):/root" -d mgmt
```
```bash
docker exec -it mgmt bash
```

Then, login into gcloud:

    root@mgmt:∼ > gcloud auth login

    Go to the following link in your browser:

    https://accounts.google.com/o/oauth2/auth?redirect_uri=urn%3Aietf%3 Awg%3Aoauth%3A2.0%3Aoob&prompt=select_acco
    unt&response_type=code& client_id=......www.googleapis.com%2Fauth%2Faccounts.reauth& access_type=offline

    Enter verification code:

You can now initialize Terraform (in the `mgmt` container) in order to eventually satisfy some plugin requirements:

```
root@mgmt:∼ > cd gcp/terraform
root@mgmt:∼/gcp/terraform > terraform init
```

Generate a new SSH key pair in the `mgmt` container:

```
root@mgmt:∼ > ssh-keygen -t rsa -b 2048
```


So, let’s go and create the Plan with the following command

```
root@mgmt:∼/infra/gcp/terraform > terraform plan
```


To execute the Plan and create the infrastructure, run Apply:

```
root@mgmt:∼/infra/gcp/terraform > terraform apply
```

The output of Terraform can be viewed again with the command ``output``.

Once the command finishes, Terraform will create a new ``terraform.tfstate`` file. Which the current state so we can later destroy. 

From terraform output update accordingly:
```bash
cat >> /etc/hosts << EOF
34.6.156.121 master
34.90.0.132 worker1
34.91.79.246 worker2
34.13.252.219 worker3
EOF
```
then update the gcphosts file with the new ips.

Now cd into the ``ansible`` folder and run the following command:
```bash
export ANSIBLE_CONFIG=ansible.cfg
```


Run the playbook *ansible-gcp-configure-nodes.yml*:

    ansible-playbook ansible-gcp-configure-nodes.yml


## 4. Installing Kubernetes

We now have to install Kubernetes on the nodes, analyze the *ansible-k8s-install.yml* and run it with:

    ansible-playbook ansible-k8s-install.yml

To check if it was correctly installed, you can also ssh into the `master` machine. To do this, you have to go to Google Cloud > Compute Engine > VM instances > master > SSH > view gcloud command and copy the command as in the image below. **If it asks you to generate keys simply press ENTER.**


Then run:

```
root@master:∼ > sudo kubectl version
```

Make sure you remain connected to the `master` machine, as you will need to run more commands ahead.

## 5. Setting up the cluster

With Kubernetes installed in all nodes, we now have to set up the cluster. To this end analyze and run the *ansible-create-cluster.yml* inside the `mgmt` container with:

    ansible-playbook ansible-create-cluster.yml


To check if the cluster was successfully created, you can go to the `master` node and then run:

```
root@master:∼ > sudo kubectl get nodes
```

Which should output:

```
NAME     STATUS   ROLES           AGE    VERSION
master   Ready    control-plane   2m6s   v1.28.14
```

 execute the following playbook:

    ansible-playbook ansible-workers-join.yml

Now that workers have joined, you can go to the `master` node and run `sudo kubectl get nodes`. It should output a cluster with all nodes.

Get and save Nginx Ingress Controller Port to access the cluster:
```bash
sudo kubectl get services -n ingress-nginx
 ```

Update the `deployment.yaml` file with the port from the previous command in the backend.
After login in https://www.duckdns.org/domains create a domain and change current_ip to one of the nodes ips and change the Gateway ip in deploment.yaml



## 6. Start a deployment
run the playbook with:

    ansible-playbook ansible-start-deployment.yml


Then you can access the app on http://agisit-g28.duckdns.org.duckdns.org:NGINX_PORT

On master

```bash
sudo kubectl get services
 ```
Then check the port of prometheus and acess
http://agisit-g28.duckdns.org.duckdns.org:PROMETHEUS_PORT

## 8. Finish and Cleanup
To delete the Kubernetes deployment run the simple ansible playbook:

    ansible-playbook ansible-delete-deployment.yml



Finally, exit the `master` machine and run:

    terraform destroy

Beware of checking in the Google Cloud console to see if everything was deleted.
At the end, exit the `mgmt` node and stop the container:

```
> exit
```