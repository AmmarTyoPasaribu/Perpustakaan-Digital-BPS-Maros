import "server-only";
import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const e = process.env;
let _s3: S3Client | undefined;

function s3() {
  return (_s3 ??= new S3Client({
    region: e.B2_REGION!,
    endpoint: e.B2_S3_ENDPOINT!,
    credentials: { accessKeyId: e.B2_KEY_ID!, secretAccessKey: e.B2_APPLICATION_KEY! },
    // Backblaze belum mendukung checksum otomatis versi baru SDK
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  }));
}

const BUCKET = () => e.B2_BUCKET_NAME!;

/**
 * URL baca bertanda tangan. Waktu tanda tangan dibulatkan per 6 jam supaya URL (dan cache browser)
 * stabil, dan berlaku minimal ±18 jam dari sekarang.
 */
export async function signedGet(
  key: string,
  opts: { download?: string; inlinePdf?: boolean } = {},
): Promise<string> {
  const step = 6 * 3600_000;
  const signingDate = new Date(Math.floor(Date.now() / step) * step);
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: BUCKET(),
      Key: key,
      ...(opts.download
        ? { ResponseContentDisposition: `attachment; filename="${opts.download.replace(/"/g, "")}"` }
        : opts.inlinePdf
          ? { ResponseContentDisposition: "inline", ResponseContentType: "application/pdf" }
          : {}),
    }),
    { expiresIn: 24 * 3600, signingDate },
  );
}

/** URL unggah langsung dari browser admin ke Backblaze (berlaku 15 menit). */
export async function signedPut(key: string, contentType: string): Promise<string> {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: BUCKET(), Key: key, ContentType: contentType }), {
    expiresIn: 900,
  });
}

export async function deleteObject(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: BUCKET(), Key: key }));
}
