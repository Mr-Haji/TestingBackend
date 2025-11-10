# 🚀 Kubernetes Deployment Guide for Sync Server

## Overview

The sync server is deployed as a **Kubernetes CronJob** that runs daily at 4 AM to synchronize MongoDB data to Supabase. This approach is ideal for batch processing workloads.

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   GitHub Push   │───▶│  GitHub Actions  │───▶│  Docker Registry│
│  (production)   │    │     CI/CD        │    │   (livomaroc)   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Kubernetes    │◀───│     kubectl      │    │   CronJob       │
│    Cluster      │    │    Deployment    │    │  (Daily 4AM)    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Files Created

### 1. Container Files
- `Dockerfile` - Multi-stage build for sync server
- `entrypoint.sh` - Container entrypoint script
- `.dockerignore` - Optimize build context

### 2. Kubernetes Resources
- `k8s-job.yaml` - Job and CronJob definitions
- `k8s-secrets.yaml.template` - Secret template
- `deploy-k8s.sh` - Deployment script

### 3. CI/CD Pipeline
- `.github/workflows/production_build-sync.yml` - GitHub Actions workflow

## Deployment Steps

### 1. Create Secrets

```bash
# Create the namespace (if it doesn't exist)
kubectl create namespace production

# Create secrets for database connections
kubectl create secret generic sync-secrets \
  --from-literal=mongo-uri="mongodb://your-mongo-uri/livo" \
  --from-literal=supabase-url="https://your-project.supabase.co" \
  --from-literal=supabase-service-role-key="your-service-role-key" \
  --namespace=production
```

### 2. Deploy to Kubernetes

```bash
# From the sync_server directory
cd backend/sync_server

# Deploy using the script
./deploy-k8s.sh

# Or manually apply
kubectl apply -f k8s-job.yaml -n production
```

### 3. Verify Deployment

```bash
# Check CronJob status
kubectl get cronjob sync-cronjob -n production

# View recent jobs
kubectl get jobs -n production -l app=sync-server

# Check job logs
kubectl logs job/JOB_NAME -n production
```

## Manual Operations

### Trigger Manual Sync

```bash
# Create a one-time job from the CronJob template
kubectl create job sync-manual-$(date +%s) --from=cronjob/sync-cronjob -n production

# Or trigger specific collection sync
kubectl create job sync-users-$(date +%s) --from=cronjob/sync-cronjob -n production
kubectl patch job sync-users-$(date +%s) -n production -p '{"spec":{"template":{"spec":{"containers":[{"name":"sync-container","args":["sync","users"]}]}}}}'
```

### Monitor Jobs

```bash
# Watch job status
kubectl get jobs -n production -l app=sync-server -w

# View logs
kubectl logs -f job/sync-manual-123456 -n production

# Clean up completed jobs
kubectl delete jobs -n production -l app=sync-server --field-selector status.successful=1
```

## CI/CD Integration

### Automatic Deployment

When code is pushed to the `production` branch with changes in `sync_server/**`:

1. **Build**: Docker image is built and pushed to `livomaroc/sync-server`
2. **Deploy**: CronJob image is updated via kubectl
3. **Test**: Optional manual job is triggered to test the new image

### Environment Variables

The environment variables are configured from **two sources**:

#### **1. Kubernetes Secrets (Sensitive Data)**
- `MONGO_URI` - MongoDB connection string
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key

#### **2. Kubernetes ConfigMap (Configuration)**
- `SYNC_ENABLED_COLLECTIONS` - Collections to sync
- `SYNC_BATCH_SIZE` - Batch size for processing
- `SYNC_MAX_RETRIES` - Maximum retry attempts
- `SYNC_DAYS_TO_SYNC` - Days of data to sync
- `SYNC_RETRY_DELAY_MS` - Delay between retries
- `SYNC_INTERVAL_HOURS` - Sync interval
- `LOG_LEVEL` - Logging level

#### **3. Static Environment Variables**
- `NODE_ENV=production`

## Resource Limits

```yaml
resources:
  requests:
    memory: "512Mi"
    cpu: "250m"
  limits:
    memory: "1Gi"
    cpu: "500m"
```

## Troubleshooting

### Common Issues

1. **Secret not found**
   ```bash
   kubectl get secrets -n production
   kubectl describe secret sync-secrets -n production
   ```

2. **Job fails to start**
   ```bash
   kubectl describe job JOB_NAME -n production
   kubectl logs job/JOB_NAME -n production
   ```

3. **CronJob not triggering**
   ```bash
   kubectl describe cronjob sync-cronjob -n production
   kubectl get events -n production --sort-by=.metadata.creationTimestamp
   ```

### Logs and Monitoring

- Job logs are available via `kubectl logs`
- Application logs are written to `/app/logs/` inside the container
- Failed jobs are retained for debugging (up to `backoffLimit`)

## Configuration Management

### **Update Sync Configuration**

To change sync settings (like enabled collections or batch size):

```bash
# Edit the ConfigMap
kubectl edit configmap sync-config -n production

# Or apply updated k8s-configmap.yaml
kubectl apply -f k8s-configmap.yaml -n production

# Restart CronJob to pick up new config (optional)
kubectl patch cronjob sync-cronjob -n production -p '{"spec":{"suspend":true}}'
kubectl patch cronjob sync-cronjob -n production -p '{"spec":{"suspend":false}}'
```

### **Update Secrets**

To change database credentials:

```bash
# Update the secret
kubectl create secret generic sync-secrets \
  --from-literal=mongo-uri="new-uri" \
  --from-literal=supabase-url="new-url" \
  --from-literal=supabase-service-role-key="new-key" \
  --namespace=production \
  --dry-run=client -o yaml | kubectl apply -f -
```

## Benefits of Kubernetes Job Approach

✅ **Automatic Scheduling**: CronJob handles daily execution
✅ **Resource Management**: Proper CPU/memory limits
✅ **Failure Handling**: Automatic retries and backoff
✅ **Configuration Management**: Separate secrets and config
✅ **Scalability**: Can run multiple jobs in parallel if needed
✅ **Monitoring**: Native Kubernetes job status tracking
✅ **Clean Up**: Automatic cleanup of completed jobs
✅ **CI/CD Integration**: Seamless deployment pipeline

This approach is much more robust than the previous shell-based execution from the jobs_server.
