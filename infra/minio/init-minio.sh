#!/bin/sh
set -eu

ALIAS="local"
BUCKET="${EVIDENCE_BUCKET:-veridt-evidence}"
RETENTION_DAYS="${EVIDENCE_RETENTION_DAYS:-1825}"

mc alias set "$ALIAS" "http://minio:9000" "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD"

if ! mc ls "$ALIAS/$BUCKET" >/dev/null 2>&1; then
  mc mb --with-lock "$ALIAS/$BUCKET"
fi

mc retention set --default GOVERNANCE "${RETENTION_DAYS}d" "$ALIAS/$BUCKET"

cat <<EOF >/tmp/capture-api-policy.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::${BUCKET}"
      ]
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:GetObjectVersion",
        "s3:PutObject",
        "s3:PutObjectRetention"
      ],
      "Resource": [
        "arn:aws:s3:::${BUCKET}/*"
      ]
    }
  ]
}
EOF

cat <<EOF >/tmp/capture-worker-policy.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:AbortMultipartUpload"
      ],
      "Resource": [
        "arn:aws:s3:::${BUCKET}/*"
      ]
    }
  ]
}
EOF

mc admin policy create "$ALIAS" capture-api-policy /tmp/capture-api-policy.json
mc admin policy create "$ALIAS" capture-worker-policy /tmp/capture-worker-policy.json

mc admin user add "$ALIAS" "$MINIO_CAPTURE_USER" "$MINIO_CAPTURE_PASSWORD"
mc admin user add "$ALIAS" "$MINIO_WORKER_USER" "$MINIO_WORKER_PASSWORD"

mc admin policy attach "$ALIAS" capture-api-policy --user "$MINIO_CAPTURE_USER" 2>/dev/null || \
  mc admin user info "$ALIAS" "$MINIO_CAPTURE_USER" | grep -q "capture-api-policy"
mc admin policy attach "$ALIAS" capture-worker-policy --user "$MINIO_WORKER_USER" 2>/dev/null || \
  mc admin user info "$ALIAS" "$MINIO_WORKER_USER" | grep -q "capture-worker-policy"
