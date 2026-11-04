// Atur CORS bucket Backblaze: browser admin boleh PUT (unggah PDF) dan GET/HEAD (pembaca PDF).
// Pakai: node --env-file=.env.local scripts/set-b2-cors.mjs [origin1,origin2,...]   (default: *)
import { S3Client, PutBucketCorsCommand, GetBucketCorsCommand } from "@aws-sdk/client-s3";
const e = process.env;
const origins = (process.argv[2] ?? "*").split(",");
const s3 = new S3Client({ region: e.B2_REGION, endpoint: e.B2_S3_ENDPOINT, credentials: { accessKeyId: e.B2_KEY_ID, secretAccessKey: e.B2_APPLICATION_KEY },
  requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" });
await s3.send(new PutBucketCorsCommand({ Bucket: e.B2_BUCKET_NAME, CORSConfiguration: { CORSRules: [
  { AllowedOrigins: origins, AllowedMethods: ["GET", "HEAD", "PUT"], AllowedHeaders: ["*"], ExposeHeaders: ["ETag", "Content-Length"], MaxAgeSeconds: 3600 },
] } }));
console.log("CORS terpasang:", JSON.stringify((await s3.send(new GetBucketCorsCommand({ Bucket: e.B2_BUCKET_NAME }))).CORSRules));
