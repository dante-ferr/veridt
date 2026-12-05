import { z } from "zod";

export const addressSchema = z.object({
  url: z
    .string()
    .trim()
    .url("Informe um endereço completo, como https://exemplo.com.")
    .regex(/^https?:/i, "O endereço deve começar com http ou https."),
});

export type AddressForm = z.infer<typeof addressSchema>;
