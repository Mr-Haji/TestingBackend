import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";
import assert from "assert";

export const s3 = new S3Client({
  forcePathStyle: false, // Configures to use subdomain/virtual calling format.
});

export async function validateS3Connection() {
  const bucket_name = process.env.AWS_BUCKET!;
  try {
    const command = new ListBucketsCommand();
    const data = await s3.send(command);
    assert(
      data.Buckets?.some(bucket => bucket.Name === bucket_name),
      `Bucket not found in output '${data}'`
    );

    console.log(`Successfully connected to s3 bucket`);
  } catch (err) {
    console.log(err, `Failed to get bucket '${bucket_name}'`);
    process.exit(1);
  }
}
