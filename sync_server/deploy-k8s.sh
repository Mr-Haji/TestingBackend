#!/bin/bash

# Kubernetes Deployment Script for Sync Server

set -e

echo "🚀 Deploying Sync Server to Kubernetes..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    print_error "kubectl is not installed or not in PATH"
    exit 1
fi

# Check if we're in the right directory
if [ ! -f "k8s-job.yaml" ]; then
    print_error "k8s-job.yaml not found. Please run this script from the sync_server directory."
    exit 1
fi

# Set namespace
NAMESPACE=${NAMESPACE:-production}
print_status "Using namespace: $NAMESPACE"

# Check if namespace exists
if ! kubectl get namespace $NAMESPACE &> /dev/null; then
    print_warning "Namespace $NAMESPACE does not exist. Creating it..."
    kubectl create namespace $NAMESPACE
fi

# Check if secrets exist
if ! kubectl get secret sync-secrets -n $NAMESPACE &> /dev/null; then
    print_error "Secret 'sync-secrets' not found in namespace $NAMESPACE"
    print_error "Please create the secret first using:"
    print_error "kubectl create secret generic sync-secrets \\"
    print_error "  --from-literal=mongo-uri=\"mongodb://your-mongo-uri/livo\" \\"
    print_error "  --from-literal=supabase-url=\"https://your-project.supabase.co\" \\"
    print_error "  --from-literal=supabase-service-role-key=\"your-service-role-key\" \\"
    print_error "  --namespace=$NAMESPACE"
    exit 1
fi

# Apply the Kubernetes resources
print_status "Applying Kubernetes resources..."
kubectl apply -f k8s-job.yaml -n $NAMESPACE

# Verify ConfigMap was created
if kubectl get configmap sync-config -n $NAMESPACE &> /dev/null; then
    print_status "✅ ConfigMap 'sync-config' created/updated successfully"
else
    print_error "❌ Failed to create ConfigMap"
    exit 1
fi

# Check if CronJob was created successfully
if kubectl get cronjob sync-cronjob -n $NAMESPACE &> /dev/null; then
    print_status "✅ CronJob 'sync-cronjob' created/updated successfully"
else
    print_error "❌ Failed to create CronJob"
    exit 1
fi

# Show the status
print_status "📊 Current CronJob status:"
kubectl get cronjob sync-cronjob -n $NAMESPACE

print_status "📋 Recent jobs:"
kubectl get jobs -n $NAMESPACE -l app=sync-server --sort-by=.metadata.creationTimestamp

print_status ""
print_status "🎯 Deployment completed successfully!"
print_status ""
print_status "📝 Useful commands:"
print_status "• Check CronJob: kubectl get cronjob sync-cronjob -n $NAMESPACE"
print_status "• View recent jobs: kubectl get jobs -n $NAMESPACE -l app=sync-server"
print_status "• Trigger manual job: kubectl create job sync-manual-\$(date +%s) --from=cronjob/sync-cronjob -n $NAMESPACE"
print_status "• View job logs: kubectl logs job/JOB_NAME -n $NAMESPACE"
print_status "• Delete old jobs: kubectl delete jobs -n $NAMESPACE -l app=sync-server --field-selector status.successful=1"
