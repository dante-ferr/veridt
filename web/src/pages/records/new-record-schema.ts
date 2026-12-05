import { z } from "zod";

export const newRecordSchema = z.object({
  kind: z.enum(["screenshot", "navigation_video"]),
  url: z
    .string()
    .trim()
    .url("Informe um endereço completo, como https://exemplo.com.")
    .regex(/^https?:/i, "O endereço deve começar com http ou https."),
  title: z
    .string()
    .trim()
    .min(1, "Informe o título.")
    .max(200, "Use no máximo 200 caracteres."),
});

export type NewRecordValues = z.infer<typeof newRecordSchema>;
