import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import { Text } from "@/components/ui/text";
import { useStartRecord } from "@/hooks/records/use-start-record";
import { applyApiError } from "@/lib/api-error";
import { newRecordSchema, type NewRecordValues } from "./new-record-schema";

const steps = [
  "Um navegador novo, sem cookies, abre o site no servidor do Veridit.",
  "Cada arquivo recebe um hash SHA-256 logo após a captura.",
  "O manifesto é assinado digitalmente e guardado sem possibilidade de edição.",
  "Você recebe por e-mail o hash do manifesto ao concluir.",
];

export default function NewRecordPage() {
  const navigate = useNavigate();
  const startRecord = useStartRecord();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<NewRecordValues>({
    resolver: zodResolver(newRecordSchema),
    defaultValues: { kind: "navigation_video", url: "", title: "" },
  });

  const submit = handleSubmit(async (values) => {
    try {
      const { id } = await startRecord.mutateAsync(values);
      navigate(`/records/${id}/session`);
    } catch (error) {
      applyApiError(error, setError, { blocked_address: "url" });
    }
  });

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_275px]">
      <Card>
        <Heading size="page" level="h1">
          Novo registro
        </Heading>
        <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
          <Controller
            control={control}
            name="kind"
            render={({ field }) => (
              <div className="flex flex-col gap-2">
                <Text className="text-[13px] font-medium">Tipo de captura</Text>
                <RadioGroup
                  aria-label="Tipo de captura"
                  className="sm:grid-cols-2"
                  value={field.value}
                  onValueChange={field.onChange}
                >
                  <RadioCard
                    value="screenshot"
                    disabled
                    title="Captura de tela"
                    description="Imagem da página inteira, feita no servidor. Ainda não disponível."
                  />
                  <RadioCard
                    value="navigation_video"
                    title="Vídeo de navegação"
                    description="Você navega ao vivo num navegador do servidor. A gravação do arquivo ainda não está disponível."
                  />
                </RadioGroup>
              </div>
            )}
          />
          <Field
            label="Endereço do site"
            placeholder="https://"
            hint="Endereços da rede interna ou privados são bloqueados."
            error={errors.url?.message}
            {...register("url")}
          />
          <Field
            label="Título do registro"
            placeholder="Ex.: Publicação em rede social"
            hint="Aparece na listagem e no relatório."
            error={errors.title?.message}
            {...register("title")}
          />
          {errors.root ? <Alert>{errors.root.message}</Alert> : null}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
            <Text>
              Custo: 1 crédito, reservado agora e devolvido se a captura falhar.
            </Text>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Abrindo navegador…" : "Iniciar registro"}
            </Button>
          </div>
        </form>
      </Card>
      <Card>
        <Heading level="h2">Como a prova é gerada</Heading>
        <ol className="flex list-inside list-decimal flex-col gap-3 text-[15px] leading-[22px]">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <Hint>
          Data e hora vêm do servidor, em UTC. O relógio do seu computador não é
          usado.
        </Hint>
      </Card>
    </div>
  );
}
