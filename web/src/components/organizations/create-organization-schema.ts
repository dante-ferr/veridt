import { z } from "zod";

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Informe um nome com pelo menos 3 caracteres.")
    .max(120, "O nome pode ter no máximo 120 caracteres."),
});

export type CreateOrganizationValues = z.infer<typeof createOrganizationSchema>;
