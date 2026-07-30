import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const region = import.meta.env.VITE_AWS_REGION || 'eu-north-1';
const accessKeyId = import.meta.env.VITE_AWS_ACCESS_KEY;
const secretAccessKey = import.meta.env.VITE_AWS_SECRET_KEY;
const bucketName = import.meta.env.VITE_AWS_BUCKET_NAME || 'eazecap-uploads-2026';

const s3Client = new S3Client({
  region,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

export const uploadSignatureToS3 = async (base64Data) => {
  if (!base64Data) return null;

  // Extract base64 part
  const base64String = base64Data.split(',')[1] || base64Data;
  const buffer = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));

  const timestamp = Date.now();
  const key = `funding-signatures/signature-${timestamp}.png`;

  const command = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: buffer,
    ContentEncoding: 'base64',
    ContentType: 'image/png',
  });

  await s3Client.send(command);

  // Return the expected S3 URL format
  return `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;
};
