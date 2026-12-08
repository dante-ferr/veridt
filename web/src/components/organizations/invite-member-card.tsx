import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { applyApiError } from "@/lib/api-error";
import {
  inviteMemberSchema,
  type InviteMemberValues,
} from "./invite-member-schema";
import { RoleSelectField } from "./role-select-field";

type InviteMemberCardProps = {
  onInvite: (values: InviteMemberValues) => Promise<unknown>;
};

function InviteMemberCard({ onInvite }: InviteMemberCardProps) {
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<InviteMemberValues>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: "", role: "employee" },
  });

  async function onSubmit(values: InviteMemberValues) {
    setInvitedEmail(null);
    try {
      await onInvite(values);
      setInvitedEmail(values.email);
      reset({ email: "", role: values.role });
    } catch (error) {
      applyApiError(error, setError, { account_not_found: "email" });
    }
  }

  return (
    <Card asChild>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Heading>Convidar pessoa</Heading>
        <Hint>
          O convite só vale para quem já tem conta no Veridt, e só é aceito por
          essa pessoa depois de entrar com o e-mail convidado.
        </Hint>
        {errors.root ? <Alert>{errors.root.message}</Alert> : null}
        <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-start">
          <Field
            label="E-mail"
            id="invite-email"
            type="email"
            autoComplete="off"
            placeholder="nome@exemplo.com.br"
            containerClassName="min-w-0 flex-1"
            error={errors.email?.message}
            {...register("email")}
          />
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <RoleSelectField
                label="Papel"
                value={field.value}
                error={errors.role?.message}
                onChange={field.onChange}
              />
            )}
          />
          <Button type="submit" disabled={isSubmitting} className="md:mt-[22px]">
            Enviar convite
          </Button>
        </div>
        {invitedEmail ? (
          <Hint role="status">Convite enviado para {invitedEmail}.</Hint>
        ) : null}
      </form>
    </Card>
  );
}

export { InviteMemberCard };
