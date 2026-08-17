import { z } from "zod";

const envSchema = z.object({
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  ADMIN_USERNAME: z.string().min(1).default("admin"),
  ADMIN_PASSWORD: z.string().min(8),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
});

let parsed: z.infer<typeof envSchema> | undefined;

export function env() {
  if (!parsed) parsed = envSchema.parse(process.env);
  return parsed;
}
