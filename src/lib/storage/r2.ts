import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  ListObjectsV2Command,
  type ListObjectsV2CommandOutput,
  type DeleteObjectsCommandOutput,
} from "@aws-sdk/client-s3";

export function isR2Configured(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_R2_ACCOUNT_ID?.trim() &&
    process.env.CLOUDFLARE_R2_ACCESS_KEY_ID?.trim() &&
    process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY?.trim() &&
    process.env.CLOUDFLARE_R2_BUCKET_NAME?.trim(),
  );
}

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
 * Extracts the S3/R2 object key from a full URL or relative key string.
 * Example: "https://pub-xxx.r2.dev/questions/user1/abc.webp" -> "questions/user1/abc.webp"
 */
export function parseR2KeyFromUrl(urlOrKey: string): string | null {
  if (!urlOrKey || typeof urlOrKey !== "string") return null;

  const trimmed = urlOrKey.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      // Remove leading slash from pathname
      const key = parsed.pathname.replace(/^\/+/, "");
      return key || null;
    } catch {
      return null;
    }
  }

  // Already a relative key
  return trimmed.replace(/^\/+/, "") || null;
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

/**
 * Deletes a single image from Cloudflare R2.
 * Returns true if successful (or if the file did not exist), false on network error.
 */
export async function deleteImageFromR2(urlOrKey: string): Promise<boolean> {
  const key = parseR2KeyFromUrl(urlOrKey);
  if (!key) return false;

  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  if (!bucketName) return false;

  try {
    const client = getR2Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    return true;
  } catch (error) {
    console.error(`Lỗi khi xóa file trên Cloudflare R2 (${key}):`, error);
    return false;
  }
}

/**
 * Deletes multiple images from Cloudflare R2 in bulk.
 * Returns the count of deleted objects.
 */
export async function deleteImagesFromR2(
  urlsOrKeys: string[],
): Promise<number> {
  const validKeys = urlsOrKeys
    .map(parseR2KeyFromUrl)
    .filter((k): k is string => Boolean(k));

  if (validKeys.length === 0) return 0;

  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  if (!bucketName) return 0;

  let totalDeleted = 0;
  try {
    const client = getR2Client();

    // S3 DeleteObjects supports up to 1,000 keys per call
    const batchSize = 1000;
    for (let i = 0; i < validKeys.length; i += batchSize) {
      const batch = validKeys.slice(i, i + batchSize);
      const res: DeleteObjectsCommandOutput = await client.send(
        new DeleteObjectsCommand({
          Bucket: bucketName,
          Delete: {
            Objects: batch.map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      );

      // If errors occurred for specific keys, log them
      if (res.Errors && res.Errors.length > 0) {
        console.warn("Một số file không thể xóa trên R2:", res.Errors);
      }
      totalDeleted += batch.length - (res.Errors?.length || 0);
    }
  } catch (error) {
    console.error("Lỗi xóa hàng loạt file trên Cloudflare R2:", error);
  }

  return totalDeleted;
}

/**
 * Lists all objects under a prefix from Cloudflare R2.
 */
export async function listR2Objects(
  prefix = "questions/",
): Promise<Array<{ key: string; lastModified?: Date; size?: number }>> {
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  if (!bucketName) return [];

  const client = getR2Client();
  const objects: Array<{ key: string; lastModified?: Date; size?: number }> =
    [];
  let continuationToken: string | undefined = undefined;

  try {
    let hasMore = true;
    while (hasMore) {
      const res: ListObjectsV2CommandOutput = await client.send(
        new ListObjectsV2Command({
          Bucket: bucketName,
          Prefix: prefix,
          ContinuationToken: continuationToken,
        }),
      );

      if (res.Contents) {
        for (const item of res.Contents) {
          if (item.Key) {
            objects.push({
              key: item.Key,
              lastModified: item.LastModified,
              size: item.Size,
            });
          }
        }
      }

      if (res.IsTruncated && res.NextContinuationToken) {
        continuationToken = res.NextContinuationToken;
      } else {
        hasMore = false;
      }
    }
  } catch (error) {
    console.error("Lỗi liệt kê file trên Cloudflare R2:", error);
  }

  return objects;
}

/**
 * Uploads a temporary OCR source file (PDF/image) to Cloudflare R2 under ocr-sources/.
 */
export async function uploadSourceFileToR2(
  buffer: Buffer | Uint8Array,
  key: string,
  contentType: string,
): Promise<string> {
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  if (!bucketName) {
    throw new Error("Chưa cấu hình biến môi trường CLOUDFLARE_R2_BUCKET_NAME.");
  }

  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }),
  );

  return key;
}

/**
 * Downloads an object buffer from Cloudflare R2 by its key.
 */
export async function getR2ObjectBuffer(key: string): Promise<Buffer> {
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  if (!bucketName) {
    throw new Error("Chưa cấu hình biến môi trường CLOUDFLARE_R2_BUCKET_NAME.");
  }

  const client = getR2Client();
  const response = await client.send(
    new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    }),
  );

  if (!response.Body) {
    throw new Error("Tệp trên bộ nhớ R2 không có nội dung.");
  }
  const bytes = await response.Body.transformToByteArray();
  return Buffer.from(bytes);
}

/**
 * Deletes an object from Cloudflare R2 by exact key without throwing.
 */
export async function deleteR2Object(key: string): Promise<boolean> {
  if (!key) return false;
  const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  if (!bucketName) return false;

  try {
    const client = getR2Client();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
      }),
    );
    return true;
  } catch (error) {
    console.error(`Lỗi xóa file tạm trên Cloudflare R2 (${key}):`, error);
    return false;
  }
}
