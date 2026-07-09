import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  APP_NAME: z.string().default("OBSIDIAN"),
  APP_URL: z.string().default("http://localhost:3000"),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be set"),
  JWT_REFRESH_SECRET: z.string().min(16, "JWT_REFRESH_SECRET must be set"),
  JWT_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  COOKIE_DOMAIN: z.string().default("localhost"),
  COOKIE_SECURE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),
  BCRYPT_SALT_ROUNDS: z
    .string()
    .default("12")
    .transform((v) => parseInt(v, 10)),
  RESEND_API_KEY: z.string().default(""),
  RESEND_FROM_EMAIL: z.string().default("OBSIDIAN <no-reply@obsidian.example.com>"),
  RESEND_REPLY_TO: z.string().default("concierge@obsidian.example.com"),
  STRIPE_SECRET_KEY: z.string().default(""),
  STRIPE_PUBLISHABLE_KEY: z.string().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().default(""),
  STRIPE_CURRENCY: z.string().default("usd"),
  BKASH_BASE_URL: z.string().default(""),
  BKASH_APP_KEY: z.string().default(""),
  BKASH_APP_SECRET: z.string().default(""),
  BKASH_USERNAME: z.string().default(""),
  BKASH_PASSWORD: z.string().default(""),
  BKASH_CALLBACK_URL: z.string().default(""),
  CLOUDINARY_CLOUD_NAME: z.string().default(""),
  CLOUDINARY_API_KEY: z.string().default(""),
  CLOUDINARY_API_SECRET: z.string().default(""),
  CLOUDINARY_UPLOAD_FOLDER: z.string().default("obsidian"),
  RATE_LIMIT_MAX: z.string().default("100").transform((v) => parseInt(v, 10)),
  RATE_LIMIT_WINDOW_MS: z
    .string()
    .default("900000")
    .transform((v) => parseInt(v, 10)),
});

export type Env = z.infer<typeof envSchema>;

function parseEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    // Don't crash in dev — fall back to defaults where possible
    console.warn("[env] Invalid environment variables:", parsed.error.flatten().fieldErrors);
    return process.env as unknown as Env;
  }
  return parsed.data;
}

export const env = parseEnv();

export const isStripeConfigured = () =>
  env.STRIPE_SECRET_KEY.length > 0 && !env.STRIPE_SECRET_KEY.includes("placeholder");

export const isBkashConfigured = () =>
  env.BKASH_APP_KEY.length > 0 && !env.BKASH_APP_KEY.includes("placeholder");

export const isResendConfigured = () =>
  env.RESEND_API_KEY.length > 0 && !env.RESEND_API_KEY.includes("placeholder");

export const isCloudinaryConfigured = () =>
  env.CLOUDINARY_CLOUD_NAME.length > 0 && !env.CLOUDINARY_CLOUD_NAME.includes("placeholder");
