import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  CreateBucketCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";

const endpoint = process.env.S3_ENDPOINT || "http://localhost:9000";
const region = process.env.S3_REGION || "us-east-1";
const accessKeyId = process.env.S3_ACCESS_KEY_ID || "localminio";
const secretAccessKey =
  process.env.S3_SECRET_ACCESS_KEY || "local-minio-example";
const forcePathStyle = process.env.S3_FORCE_PATH_STYLE !== "false";

export const BUCKET_NAME = process.env.S3_BUCKET || "quizmaker";

export const s3Client = new S3Client({
  endpoint,
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
  forcePathStyle,
});

let bucketInitialized = false;

export async function ensureBucket(): Promise<void> {
  if (bucketInitialized) return;
  try {
    await s3Client.send(new HeadBucketCommand({ Bucket: BUCKET_NAME }));
    bucketInitialized = true;
  } catch {
    try {
      await s3Client.send(new CreateBucketCommand({ Bucket: BUCKET_NAME }));
      bucketInitialized = true;
    } catch (createErr) {
      console.warn("Failed to ensure S3 bucket exists:", createErr);
    }
  }
}

export async function uploadToStorage(
  key: string,
  body: Uint8Array | Buffer,
  contentType: string,
): Promise<string> {
  await ensureBucket();

  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  return key;
}

export async function getFromStorage(key: string): Promise<Uint8Array> {
  await ensureBucket();

  const response = await s3Client.send(
    new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    }),
  );

  if (!response.Body) {
    throw new Error(`File ${key} not found or empty in storage.`);
  }

  return response.Body.transformToByteArray();
}

export async function deleteFromStorage(key: string): Promise<void> {
  await ensureBucket();

  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    }),
  );
}
