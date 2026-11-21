import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

function getR2Client(): S3Client {
  const accountId = process.env.CLOUDFLARE_R2_ACCOUNT_ID;
  const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Thiếu biến môi trường Cloudflare R2 (CLOUDFLARE_R2_ACCOUNT_ID, CLOUDFLARE_R2_ACCESS_KEY_ID, CLOUDFLARE_R2_SECRET_ACCESS_KEY).",
    );
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

/**
 * Uploads an image buffer to Cloudflare R2 and returns its public URL.
 */
export async function uploadImageToR2(
  buffer: Buffer | Uint8Array,
  fileName: string,
  contentType: string,
): Promise<string> {
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  const publicUrl = process.env.CLOUDFLARE_R2_PUBLIC_URL;

  if (!bucketName) {
    throw new Error("Chưa cấu hình biến môi trường CLOUDFLARE_R2_BUCKET_NAME.");
  }

  const client = getR2Client();

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: fileName,
    Body: buffer,
    ContentType: contentType,
    CacheControl: "public, max-age=31536000, immutable",
  });

  await client.send(command);

  const baseUrl = (publicUrl || "").replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("Chưa cấu hình biến môi trường CLOUDFLARE_R2_PUBLIC_URL.");
  }

  return `${baseUrl}/${fileName}`;
}
