# kind, kubectl, Helm install on camera

## intro
We need a Kubernetes cluster to run k6 on more than one machine. kind runs a whole cluster inside Docker
containers on your laptop, kubectl talks to the cluster and Helm installs packaged software into it.
Docker must already be running. Commands are for Linux x86-64; on macOS use `brew install kind kubectl helm`.

## cmd: docker version --format '{{.Server.Version}}'
kind needs Docker, so we check first that the Docker server answers.

## cmd: curl -Lo ./kind https://kind.sigs.k8s.io/dl/latest/kind-linux-amd64 && chmod +x ./kind && sudo mv ./kind /usr/local/bin/kind
kind is one binary: download it, make it executable and move it onto the PATH.

## cmd: kind version
The version line proves the binary runs.

## cmd: curl -LO "https://dl.k8s.io/release/$(curl -Ls https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl" && chmod +x kubectl && sudo mv kubectl /usr/local/bin/kubectl
kubectl is also one binary; the inner curl asks for the newest stable version number.

## cmd: kubectl version --client
Only the client version for now, because there is no cluster yet.

## cmd: curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
Helm ships an install script that picks the right build for your machine.

## cmd: helm version --short
Helm answers with its version, so all three tools are installed.

## cmd: kind create cluster --config k8s/kind-config.yaml
This file asks for a cluster named k6course with one control plane and two workers; it takes about half a minute.

## cmd: kubectl get nodes
Three nodes; wait until every one says Ready.

## cmd: kubectl apply -f k8s/quickpizza.yaml && kubectl rollout status deploy/quickpizza
We deploy QuickPizza into the cluster as the first test target and wait until both copies are ready.

## cmd: curl -s --retry 10 --retry-all-errors --retry-delay 2 -o /dev/null -w '%{http_code}\n' http://localhost:30333/ready
The kind config maps port 30333 to the host, so a 200 here means the app in the cluster is reachable. The retries cover the few seconds the node port needs after the rollout.

## outro
We have a three node cluster with an application in it. To delete everything later run
`kind delete cluster --name k6course`. Next we install the k6 Operator and let the cluster run our test.
