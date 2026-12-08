import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useNavigate } from "react-router";
import { ScreenshotProgressCard } from "@/components/records/screenshot-progress-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { RadioCard, RadioGroup } from "@/components/ui/radio-group";
import { Text } from "@/components/ui/text";
import { useGetMyOrganization } from "@/hooks/organizations/use-get-my-organization";
import { useCancelRecord } from "@/hooks/records/use-cancel-record";
import { useGetCapture } from "@/hooks/records/use-get-capture";
import { useStartRecord } from "@/hooks/records/use-start-record";
import { applyApiError, errorMessage } from "@/lib/api-error";
import { can } from "@/lib/organization-permissions";
import { queryKeys } from "@/lib/query-keys";
import type { CaptureStatus } from "@/services/records";
import { useOrganizationContextStore } from "@/stores/organization-context-store";
import { newRecordSchema, type NewRecordValues } from "./new-record-schema";

const steps = [
  "Um navegador novo, sem cookies, abre o site no servidor do Veridit.",
  "Cada arquivo recebe um hash SHA-256 logo após a captura.",
  "O manifesto é assinado digitalmente e guardado sem possibilidade de edição.",
  "Você recebe por e-mail o hash do manifesto ao concluir.",
];

export default function NewRecordPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const organizationId = useOrganizationContextStore(
    (state) => state.organizationId,
  );
  const organizationQuery = useGetMyOrganization();
  const startRecord = useStartRecord();
  const cancelRecord = useCancelRecord();
  const { reset: resetCancel } = cancelRecord;
  const [activeScreenshot, setActiveScreenshot] =
    useState<CaptureStatus | null>(null);

  const isConsultant =
    organizationId !== null &&
    organizationQuery.data != null &&
    !can(organizationQuery.data.role, "record_evidence");

  const captureQuery = useGetCapture(activeScreenshot?.id ?? null);
  const liveCapture = captureQuery.data ?? activeScreenshot;
  const liveStatus = liveCapture?.status;

  // Clear tracked screenshot when switching Personal/Organization context.
  useEffect(() => {
    setActiveScreenshot(null);
    resetCancel();
  }, [organizationId, resetCancel]);

  // Refresh lists and credit balance once the screenshot finishes.
  useEffect(() => {
    if (
      liveStatus === "completed" ||
      liveStatus === "failed" ||
      liveStatus === "cancelled"
    ) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.records._def });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.credits.balance._def,
      });
    }
  }, [liveStatus, queryClient]);

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewRecordValues>({
    resolver: zodResolver(newRecordSchema),
    defaultValues: { kind: "screenshot", url: "", title: "" },
  });

  const selectedKind = useWatch({ control, name: "kind" });

  const submit = handleSubmit(async (values) => {
    try {
      const created = await startRecord.mutateAsync(values);
      if (values.kind === "navigation_video") {
        navigate(`/records/${created.id}/session`);
        return;
      }
      cancelRecord.reset();
      setActiveScreenshot({
        id: created.id,
        title: values.title,
        url: values.url,
        kind: "screenshot",
        status: created.status,
        startedAt: new Date().toISOString(),
        finishedAt: null,
      });
    } catch (error) {
      applyApiError(error, setError, { blocked_address: "url" });
    }
  });

  const handleReset = () => {
    setActiveScreenshot(null);
    cancelRecord.reset();
    reset({ kind: "screenshot", url: "", title: "" });
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_275px]">
      {liveCapture ? (
        <ScreenshotProgressCard
          capture={liveCapture}
          cancelling={cancelRecord.isPending}
          cancelError={
            cancelRecord.error ? errorMessage(cancelRecord.error) : undefined
          }
          onCancel={() => cancelRecord.mutate(liveCapture.id)}
          onReset={handleReset}
        />
      ) : (
        <Card>
          <Heading size="page" level="h1">
            Novo registro
          </Heading>
          {isConsultant ? (
            <Alert>
              No papel de consultor, você pode consultar o acervo da
              organização, mas não pode iniciar novas capturas. Troque para o
              contexto pessoal no topo para registrar na sua conta.
            </Alert>
          ) : null}
          <form className="flex flex-col gap-4" noValidate onSubmit={submit}>
            <Controller
              control={control}
              name="kind"
              render={({ field }) => (
                <div className="flex flex-col gap-2">
                  <Text className="text-[13px] font-medium">
                    Tipo de captura
                  </Text>
                  <RadioGroup
                    aria-label="Tipo de captura"
                    className="sm:grid-cols-2"
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <RadioCard
                      value="screenshot"
                      title="Captura de tela"
                      description="Imagem da página inteira, capturada em navegador isolado no servidor com manifesto assinado."
                    />
                    <RadioCard
                      value="navigation_video"
                      title="Vídeo de navegação"
                      description="Você navega ao vivo num navegador do servidor, gravado em vídeo com manifesto assinado."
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
                Custo: 1 crédito, reservado agora e devolvido se a captura
                falhar.
              </Text>
              <Button type="submit" disabled={isSubmitting || isConsultant}>
                {isSubmitting
                  ? selectedKind === "screenshot"
                    ? "Enfileirando captura…"
                    : "Abrindo navegador…"
                  : "Iniciar registro"}
              </Button>
            </div>
          </form>
        </Card>
      )}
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
