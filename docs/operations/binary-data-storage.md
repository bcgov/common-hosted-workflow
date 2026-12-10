# n8n Binary Data Storage

n8n workflows can produce and consume binary data when processing files such as documents, images, PDFs, email attachments, and files downloaded from external services. This binary data must be stored somewhere between nodes and across the workflow execution lifetime. This document describes how binary data storage is configured in Common Hosted Workflow and what operators need to know.

> **Note:** This document applies to n8n 3.4.5. Binary data storage behavior and configuration can change between releases.

---

## Background: Why Binary Data Storage Matters in Queue Mode

n8n supports `filesystem` (pod local disk), `database`, `s3` (external object storage), and `azure` binary data modes. The legacy in-memory `default` mode was removed in n8n 3.

CHW runs n8n in queue mode (EXECUTIONS_MODE: queue), where execution jobs are processed by worker pods. Because worker pods have separate local filesystems, binary data stored only on a pod's local filesystem cannot be reliably shared when subsequent execution work runs on another pod. S3 provides shared external storage so binary data can be accessed by the different n8n instances processing the execution.

### Filesystem storage location (n8n 3)

The default filesystem location is `~/.n8n/storage`. n8n 2.47.7 already used that location on fresh installs but continued to use `~/.n8n/binaryData` when the legacy directory existed.

On first start, n8n 3.4.5 renames the legacy directory when using the default paths. Startup fails if both directories exist, regardless of the active binary-data mode. Check the shared volume before the upgrade, including on S3 and database deployments:

- Stop the old n8n processes before the rename so they cannot recreate the legacy directory. Back up the volume and let n8n create or rename `storage` on startup.
- If both directories already exist, reconcile their contents into `storage` from the backup before removing `binaryData` and starting n8n.
- If a deployment mounts directly at `binaryData`, move the mount rather than relying on n8n to rename a mount point. An explicit `N8N_STORAGE_PATH` or `N8N_BINARY_DATA_STORAGE_PATH` overrides the automatic rename.

The CHW Helm chart mounts its shared volume at `/home/node`, so the automatic rename can run without a mount change. `N8N_MIGRATE_FS_STORAGE_PATH` was removed in n8n 3.

---

## OpenShift

OpenShift uses the BC Gov OCIO object store (`commonservices.objectstore.gov.bc.ca`) as the S3 backend.

### Environment Variables

For S3-backed Gold deployments, the Helm overlays set the storage modes and the bucket under `n8n.env`. The chart passes these and the S3 endpoint settings from `helm/main/values.yaml` to main, worker and webhook pods:

| Variable                                | Value                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `N8N_DEFAULT_BINARY_DATA_MODE`          | `s3`                                                                                            |
| `N8N_EXECUTION_DATA_STORAGE_MODE`       | `s3`                                                                                            |
| `N8N_EXTERNAL_STORAGE_S3_HOST`          | `commonservices.objectstore.gov.bc.ca`                                                          |
| `N8N_EXTERNAL_STORAGE_S3_PROTOCOL`      | `https`                                                                                         |
| `N8N_EXTERNAL_STORAGE_S3_BUCKET_NAME`   | `workflow-dev` / `workflow-test` / `workflow-prod` — set per environment in the env values file |
| `N8N_EXTERNAL_STORAGE_S3_BUCKET_REGION` | `ca-central-1`                                                                                  |

### Credentials

Access key and secret are injected from the `chwf-s3-account` Kubernetes secret via `n8n.extraEnv` in `helm/main/values.yaml`:

```yaml
N8N_EXTERNAL_STORAGE_S3_ACCESS_KEY:
  valueFrom:
    secretKeyRef:
      name: chwf-s3-account
      key: access-key
N8N_EXTERNAL_STORAGE_S3_ACCESS_SECRET:
  valueFrom:
    secretKeyRef:
      name: chwf-s3-account
      key: secret-key
```

The `chwf-s3-account` secret must exist in the namespace and contain credentials with read/write access to the n8n S3 bucket before deploying.

---

## Operational Considerations

### Enterprise License Required

S3 binary data storage and S3 execution data storage are both n8n Enterprise features and require a valid Enterprise license. n8n will not start in `s3` mode for either feature without one.

If the Enterprise license is approaching expiration, renew it before expiry. Do not rely on automatic fallback behavior — n8n will refuse to start rather than silently downgrade to another mode.

### Pruning S3 Data

n8n 3.4.5 deletes execution JSON and binary objects from S3 when it hard-deletes executions using that backend. The CHW image adds `Content-MD5` to the S3 bulk delete request for OCIO compatibility.

CHW leaves object expiration to n8n's execution retention policy. A blanket bucket expiration rule can remove files that a waiting execution still needs when it resumes.

### Object Key Format

Binary files are stored at:

```
workflows/{workflowId}/executions/{executionId}/binary_data/{binaryFileId}
```

This path is managed entirely by n8n — do not rename or reorganise objects manually.

### Path-Style Requests

The BC Gov object-storage endpoint (`commonservices.objectstore.gov.bc.ca`) is compatible with path-style S3 URLs (`host/bucket/key`) and requires no additional n8n configuration.
