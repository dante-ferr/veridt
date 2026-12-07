import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ActionRow } from "@/components/ui/action-row";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { Text } from "@/components/ui/text";
import { applyApiError } from "@/lib/api-error";
import {
  createOrganizationSchema,
  type CreateOrganizationValues,
} from "./create-organization-schema";

type CreateOrganizationCardProps = {
  onCreate: (values: CreateOrganizationValues) => Promise<unknown>;
};

function CreateOrganizationCard({ onCreate }: CreateOrganizationCardProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrganizationValues>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: { name: "" },
  });

  async function onSubmit(values: CreateOrganizationValues) {
    try {
      await onCreate(values);
    } catch (error) {
      applyApiError(error, setError);
    }
  }

  return (
    <Card asChild className="max-w-[560px]">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Heading>Criar organização</Heading>
        <Text muted>
          Cada pessoa pertence a uma só organização. Quem cria a organização
          vira admin. Para entrar em outra, é preciso receber um convite no
          e-mail da sua conta.
        </Text>
        {errors.root ? <Alert>{errors.root.message}</Alert> : null}
        <Field
          label="Nome"
          id="organization-name"
          autoComplete="organization"
          placeholder="Escritório Silva e Associados"
          error={errors.name?.message}
          {...register("name")}
        />
        <ActionRow>
          <Hint>De 3 a 120 caracteres.</Hint>
          <Button type="submit" disabled={isSubmitting}>
            Criar organização
          </Button>
        </ActionRow>
      </form>
    </Card>
  );
}

export { CreateOrganizationCard };
