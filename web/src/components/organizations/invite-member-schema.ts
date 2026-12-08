import { z } from "zod";

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Informe o e-mail.")
    .pipe(z.email("Informe um e-mail válido.")),
  role: z.enum(["admin", "employee", "consultant"], "Escolha um papel."),
});

export type InviteMemberValues = z.infer<typeof inviteMemberSchema>;
