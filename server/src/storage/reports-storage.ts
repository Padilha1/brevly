import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

import { env } from "../env.js";

export type ReportsStorage = {
  uploadCsv(key: string, content: string): Promise<string>;
};

export class S3ReportsStorage implements ReportsStorage {
  private readonly client = new S3Client({
    region: env.AWS_REGION
  });

  async uploadCsv(key: string, content: string) {
    if (!env.AWS_S3_REPORTS_BUCKET || !env.AWS_CDN_PUBLIC_URL) {
      throw new Error("CSV storage is not configured");
    }

    await this.client.send(
      new PutObjectCommand({
        Bucket: env.AWS_S3_REPORTS_BUCKET,
        Key: key,
        Body: content,
        ContentType: "text/csv; charset=utf-8"
      })
    );

    return new URL(key, `${env.AWS_CDN_PUBLIC_URL}/`).toString();
  }
}
