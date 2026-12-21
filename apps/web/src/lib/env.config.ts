import { z } from "zod";
const envSchema = z.object({
 appName: z.string().trim().min(1),
 apiBaseUrl: z.url(),
 apiTimeout: z.coerce.number().int().positive(),
});
export const env = envSchema.parse({
 appName: process.env.NEXT_PUBLIC_APP_NAME ?? "PizzaERP",
 apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://localhost:7001/api",
 apiTimeout: process.env.NEXT_PUBLIC_API_TIMEOUT ?? "30000",
});
