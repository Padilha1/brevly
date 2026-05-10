import "dotenv/config";

import { z } from "zod";

const envSchema = z
  .object({
    DATABASE_URL: z.string().url().default("postgres://brevly:brevly@localhost:5432/brevly"),
    PORT: z.coerce.number().int().positive().default(3333),
    APP_BASE_URL: z.string().url().default("http://localhost:3333"),
    FRONTEND_URL: z.string().url().default("http://localhost:5173"),
    FRONTEND_URLS: z.string().optional(),
    SHORT_URL_BASE: z.string().url().default("http://localhost:5173"),
    AWS_REGION: z.string().default("us-east-1"),
    AWS_ACCESS_KEY_ID: z.string().optional(),
    AWS_SECRET_ACCESS_KEY: z.string().optional(),
    AWS_S3_REPORTS_BUCKET: z.string().optional(),
    AWS_CDN_PUBLIC_URL: z.string().url().optional(),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development")
  })
  .transform((env) => ({
    ...env,
    ALLOWED_ORIGINS: (env.FRONTEND_URLS ?? env.FRONTEND_URL)
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  }));

export const env = envSchema.parse(process.env);
