import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const uploadBucket = "uploads";

const s3 = new S3Client({
  endpoint: requiredEnv("AWS_ENDPOINT_URL_S3"),
  region: requiredEnv("AWS_REGION"),
  credentials: {
    accessKeyId: requiredEnv("AWS_ACCESS_KEY_ID"),
    secretAccessKey: requiredEnv("AWS_SECRET_ACCESS_KEY"),
  },
  forcePathStyle: true,
});

export async function checkUploadBucket() {
  await s3.send(new HeadBucketCommand({ Bucket: uploadBucket }));
}

export async function uploadObject(
  key: string,
  body: Uint8Array,
  contentType: string,
) {
  await s3.send(
    new PutObjectCommand({
      Bucket: uploadBucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function createDownloadUrl(key: string) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: uploadBucket, Key: key }),
    { expiresIn: 3600 },
  );
}

export async function deleteObject(key: string) {
  await s3.send(
    new DeleteObjectCommand({ Bucket: uploadBucket, Key: key }),
  );
}
