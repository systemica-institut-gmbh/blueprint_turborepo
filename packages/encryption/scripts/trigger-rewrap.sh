#!/bin/bash

# triggerRewrap.sh - Trigger KEK re-wrapping job in Kubernetes
# Usage: ./scripts/trigger-rewrap.sh [KEK] [FROM_VERSION] [TO_VERSION] [COLLECTIONS] [OPTIONS]

set -euo pipefail

# Default values
DEFAULT_KEK="KEK1"
DEFAULT_FROM_VERSION="v1"
DEFAULT_TO_VERSION="v2"
DEFAULT_COLLECTIONS="users,documents,profiles"
DEFAULT_BATCH_SIZE="100"
DEFAULT_NAMESPACE="default"

# Parse command line arguments
KEK=${1:-$DEFAULT_KEK}
FROM_VERSION=${2:-$DEFAULT_FROM_VERSION}
TO_VERSION=${3:-$DEFAULT_TO_VERSION}
COLLECTIONS=${4:-$DEFAULT_COLLECTIONS}
BATCH_SIZE=${5:-$DEFAULT_BATCH_SIZE}
NAMESPACE=${6:-$DEFAULT_NAMESPACE}

# Options parsing
DRY_RUN=""
WAIT_FOR_COMPLETION=""
FOLLOW_LOGS=""

while [[ $# -gt 0 ]]; do
    case $1 in
        --dry-run)
            DRY_RUN="--dry-run"
            shift
            ;;
        --wait)
            WAIT_FOR_COMPLETION="true"
            shift
            ;;
        --follow|-f)
            FOLLOW_LOGS="true"
            WAIT_FOR_COMPLETION="true"
            shift
            ;;
        --namespace|-n)
            NAMESPACE="$2"
            shift 2
            ;;
        --help|-h)
            echo "Usage: $0 [KEK] [FROM_VERSION] [TO_VERSION] [COLLECTIONS] [BATCH_SIZE] [OPTIONS]"
            echo ""
            echo "Arguments:"
            echo "  KEK              KEK to rotate (KEK1 or KEK2) [default: $DEFAULT_KEK]"
            echo "  FROM_VERSION     Old KEK version [default: $DEFAULT_FROM_VERSION]"
            echo "  TO_VERSION       New KEK version [default: $DEFAULT_TO_VERSION]"
            echo "  COLLECTIONS      Comma-separated collections [default: $DEFAULT_COLLECTIONS]"
            echo "  BATCH_SIZE       Batch size for processing [default: $DEFAULT_BATCH_SIZE]"
            echo ""
            echo "Options:"
            echo "  --dry-run        Preview changes without applying them"
            echo "  --wait           Wait for job completion"
            echo "  --follow, -f     Follow job logs (implies --wait)"
            echo "  --namespace, -n  Kubernetes namespace [default: $DEFAULT_NAMESPACE]"
            echo "  --help, -h       Show this help message"
            echo ""
            echo "Examples:"
            echo "  $0                                    # Use all defaults"
            echo "  $0 KEK2 v2 v3                        # Rotate KEK2 from v2 to v3"
            echo "  $0 KEK1 v1 v2 \"users,documents\"      # Rotate specific collections"
            echo "  $0 KEK1 v1 v2 \"users\" 50 --dry-run   # Dry run with smaller batch"
            echo "  $0 KEK1 v1 v2 \"users\" 100 --follow   # Follow logs"
            exit 0
            ;;
        *)
            break
            ;;
    esac
done

# Validate inputs
if [[ ! "$KEK" =~ ^KEK[12]$ ]]; then
    echo " Error: KEK must be KEK1 or KEK2, got: $KEK"
    exit 1
fi

if [[ ! "$FROM_VERSION" =~ ^v[0-9]+$ ]]; then
    echo " Error: FROM_VERSION must be in format 'v1', 'v2', etc., got: $FROM_VERSION"
    exit 1
fi

if [[ ! "$TO_VERSION" =~ ^v[0-9]+$ ]]; then
    echo " Error: TO_VERSION must be in format 'v1', 'v2', etc., got: $TO_VERSION"
    exit 1
fi

if [[ ! "$BATCH_SIZE" =~ ^[0-9]+$ ]] || [[ "$BATCH_SIZE" -le 0 ]]; then
    echo " Error: BATCH_SIZE must be a positive integer, got: $BATCH_SIZE"
    exit 1
fi

if [[ -z "$COLLECTIONS" ]]; then
    echo " Error: COLLECTIONS cannot be empty"
    exit 1
fi

# Generate unique job name with timestamp
TIMESTAMP=$(date +%s)
JOB_NAME="rewrap-${KEK,,}-${FROM_VERSION}-to-${TO_VERSION}-${TIMESTAMP}"

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo " Error: kubectl is not installed or not in PATH"
    exit 1
fi

# Check if we can connect to Kubernetes
if ! kubectl cluster-info &> /dev/null; then
    echo " Error: Cannot connect to Kubernetes cluster"
    echo "   Make sure kubectl is configured and you have access to the cluster"
    exit 1
fi

# Check if the job template exists
if ! kubectl get job kek-rewrap-job-template -n "$NAMESPACE" &> /dev/null; then
    echo " Error: Job template 'kek-rewrap-job-template' not found in namespace '$NAMESPACE'"
    echo "   Make sure you have deployed the job template from k8s/rewrap-job.yaml"
    exit 1
fi

echo " Triggering KEK re-wrapping job"
echo "=========================================="
echo "   Job Name: $JOB_NAME"
echo "   Namespace: $NAMESPACE"
echo "   KEK: $KEK"
echo "   Version: $FROM_VERSION → $TO_VERSION"
echo "   Collections: $COLLECTIONS"
echo "   Batch Size: $BATCH_SIZE"
if [[ -n "$DRY_RUN" ]]; then
    echo "   Mode: DRY RUN (no changes will be made)"
fi
echo ""

# Create the job from template
echo " Creating job from template..."

# Build the args array
ARGS="--kek,$KEK,--from,$FROM_VERSION,--to,$TO_VERSION,--collections,$COLLECTIONS,--batch-size,$BATCH_SIZE"
if [[ -n "$DRY_RUN" ]]; then
    ARGS="$ARGS,--dry-run"
fi

# Create job with substituted values
kubectl create job "$JOB_NAME" \
    --from=job/kek-rewrap-job-template \
    -n "$NAMESPACE" \
    --dry-run=client -o yaml | \
    sed "s/KEK1/$KEK/g" | \
    sed "s/v1/$FROM_VERSION/g" | \
    sed "s/v2/$TO_VERSION/g" | \
    sed "s/users,documents,profiles/$COLLECTIONS/g" | \
    sed "s/100/$BATCH_SIZE/g" | \
    sed "s/name: kek-rewrap-job-template/name: $JOB_NAME/g" | \
    kubectl apply -f -

if [[ $? -eq 0 ]]; then
    echo " Job '$JOB_NAME' created successfully"
else
    echo " Failed to create job"
    exit 1
fi

echo ""
echo " Monitoring commands:"
echo "   Status: kubectl get job $JOB_NAME -n $NAMESPACE"
echo "   Logs:   kubectl logs job/$JOB_NAME -n $NAMESPACE"
echo "   Delete: kubectl delete job $JOB_NAME -n $NAMESPACE"
echo ""

# Wait for job to start
echo "⏳ Waiting for job to start..."
kubectl wait --for=condition=Ready pod -l job-name="$JOB_NAME" -n "$NAMESPACE" --timeout=60s

if [[ $? -eq 0 ]]; then
    echo " Job pod is ready"
else
    echo "  Job pod may be taking longer to start"
fi

# Follow logs if requested
if [[ -n "$FOLLOW_LOGS" ]]; then
    echo ""
    echo " Following job logs (press Ctrl+C to stop):"
    echo "=============================================="
    kubectl logs job/"$JOB_NAME" -n "$NAMESPACE" -f
fi

# Wait for completion if requested
if [[ -n "$WAIT_FOR_COMPLETION" && -z "$FOLLOW_LOGS" ]]; then
    echo ""
    echo "⏳ Waiting for job completion..."
    kubectl wait --for=condition=Complete job/"$JOB_NAME" -n "$NAMESPACE" --timeout=7200s
    
    if [[ $? -eq 0 ]]; then
        echo " Job completed successfully"
        echo ""
        echo " Final job logs:"
        echo "=================="
        kubectl logs job/"$JOB_NAME" -n "$NAMESPACE" --tail=50
    else
        echo " Job did not complete within timeout or failed"
        echo ""
        echo " Recent job logs:"
        echo "=================="
        kubectl logs job/"$JOB_NAME" -n "$NAMESPACE" --tail=50
        
        echo ""
        echo " Job status:"
        kubectl describe job "$JOB_NAME" -n "$NAMESPACE"
        exit 1
    fi
fi

echo ""
echo " Re-wrapping job triggered successfully!"
echo ""
echo "To check the job status later:"
echo "  kubectl get job $JOB_NAME -n $NAMESPACE"
echo ""
echo "To view the logs:"
echo "  kubectl logs job/$JOB_NAME -n $NAMESPACE"
echo ""
echo "To clean up after completion:"
echo "  kubectl delete job $JOB_NAME -n $NAMESPACE"