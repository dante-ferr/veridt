import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { Wordmark } from "@/components/brand/wordmark";
import { RecordField } from "@/components/records/record-field";
import { RemoteScreen } from "@/components/records/remote-screen";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Heading } from "@/components/ui/heading";
import { Hint } from "@/components/ui/hint";
import { Input } from "@/components/ui/input";
import { StateBadge } from "@/components/ui/state-badge";
import { Text } from "@/components/ui/text";
import { useCancelRecord } from "@/hooks/records/use-cancel-record";
import { useConcludeRecord } from "@/hooks/records/use-conclude-record";
import { useGetCapture } from "@/hooks/records/use-get-capture";
import { useVideoSession } from "@/hooks/records/use-video-session";
import { errorMessage } from "@/lib/api-error";
import { formatDateTimeUtc } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import { addressSchema, type AddressForm } from "./video-session-schema";

const limitSeconds = 15 * 60;

const endings: Record<string, string> = {
  concluded: "Gravação encerrada. Finalizando vídeo e assinando o manifesto…",
  cancelled: "Registro cancelado. O crédito reservado foi devolvido.",
  disconnected:
    "A conexão caiu e a sessão foi encerrada. O crédito reservado foi devolvido.",
  expired:
    "O tempo máximo da sessão terminou. O crédito reservado foi devolvido.",
  not_found: "Não há sessão aberta para este registro.",
  busy: "Esta sessão já está aberta em outra janela.",
  browser_failed:
    "O navegador do servidor falhou. O crédito reservado foi devolvido.",
  unauthenticated: "Entre novamente para continuar.",
};

function clock(seconds: number) {
  const two = (value: number) => String(value).padStart(2, "0");
  return `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`;
}

function useElapsedSeconds(startedAt: string | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!startedAt) return 0;
  const elapsed = Math.floor((now - Date.parse(startedAt)) / 1000);
  return Math.max(0, Math.min(limitSeconds, elapsed));
}

export default function VideoSessionPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const session = useVideoSession(id);
  const elapsed = useElapsedSeconds(session.startedAt);
  const live = session.status === "live";
  const navigate = useNavigate();
  const concludeRecord = useConcludeRecord();
  const cancelRecord = useCancelRecord();
  const [sealing, setSealing] = useState(false);

  const captureQuery = useGetCapture(id, sealing);
  const sealedStatus = captureQuery.data?.status;
  const sealingFailed = sealing && sealedStatus === "failed";

  useEffect(() => {
    if (!sealing || !sealedStatus) return;
    if (
      sealedStatus === "completed" ||
      sealedStatus === "failed" ||
      sealedStatus === "cancelled"
    ) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.records._def });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.credits.balance._def,
      });
    }
    if (sealedStatus === "completed") {
      navigate(`/records/${id}`);
    }
  }, [sealing, sealedStatus, id, navigate, queryClient]);

  const finishing = concludeRecord.isPending || cancelRecord.isPending || sealing;
  const finishError = concludeRecord.error ?? cancelRecord.error;

  const handleConclude = () =>
    concludeRecord.mutate(id, {
      onSuccess: () => setSealing(true),
    });

  const handleCancel = () =>
    cancelRecord.mutate(id, {
      onSuccess: () => navigate(`/records/${id}`),
    });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<AddressForm>({
    resolver: zodResolver(addressSchema),
    defaultValues: { url: "" },
  });

  // Follows the remote page, unless the user is typing an address.
  useEffect(() => {
    if (session.url && document.activeElement?.getAttribute("name") !== "url")
      setValue("url", session.url);
  }, [session.url, setValue]);

  return (
    <div className="min-h-svh">
      <header className="flex flex-wrap items-center justify-between gap-4 bg-surface px-6 py-4 shadow-[inset_0_-1px_0_var(--line)]">
        <div className="flex flex-wrap items-center gap-4">
          <Wordmark className="text-xl leading-7" />
          <span className="text-[15px] font-medium">{session.title}</span>
          {live ? (
            <>
              <StateBadge code="EM_ANDAMENTO" label="Ao vivo" tone="pending" />
              <span className="font-mono text-[13px]">
                {clock(elapsed)} / {clock(limitSeconds)}
              </span>
            </>
          ) : null}
        </div>
        {(live || finishing) && !sealingFailed ? (
          <div className="flex gap-3">
            <Button
              variant="danger"
              disabled={finishing}
              onClick={handleCancel}
            >
              Cancelar
            </Button>
            <Button disabled={finishing} onClick={handleConclude}>
              {sealing ? "Selando evidência…" : "Concluir gravação"}
            </Button>
          </div>
        ) : (
          <Button variant="outline" asChild>
            <Link to={`/records/${id}`}>Ver registro</Link>
          </Button>
        )}
      </header>
      {finishError ? (
        <Alert className="px-6 pt-4">{errorMessage(finishError)}</Alert>
      ) : null}
      {sealing && !sealingFailed ? (
        <div className="px-6 pt-4">
          <Text muted>
            Finalizando a gravação em vídeo, conferindo o hash SHA-256 e
            assinando o manifesto de evidências…
          </Text>
        </div>
      ) : null}
      {sealingFailed ? (
        <div className="px-6 pt-4">
          <Alert>
            Falha ao selar a evidência do vídeo. O crédito reservado foi
            devolvido à carteira utilizada.
          </Alert>
        </div>
      ) : null}
      <div className="mx-auto grid w-full max-w-[1900px] items-start gap-5 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="mx-auto w-full max-w-[max(640px,calc((100svh-220px)*16/9))] overflow-hidden rounded border-2 border-seal bg-surface">
          <form
            className="flex gap-2 bg-seal-tint p-3"
            onSubmit={handleSubmit(({ url }) => {
              session.send({ type: "navigate", url });
              (document.activeElement as HTMLElement | null)?.blur();
            })}
          >
            <Button
              variant="outline"
              aria-label="Voltar"
              disabled={!live}
              onClick={() => session.send({ type: "back" })}
            >
              ←
            </Button>
            <Button
              variant="outline"
              aria-label="Recarregar"
              disabled={!live}
              onClick={() => session.send({ type: "reload" })}
            >
              ↻
            </Button>
            <Input
              aria-label="Endereço"
              className="bg-surface font-mono"
              disabled={!live}
              {...register("url")}
            />
          </form>
          {errors.url ? (
            <Alert className="p-3">{errors.url.message}</Alert>
          ) : null}
          {session.status === "ended" ? (
            <Alert className="p-6">
              {sealingFailed
                ? "Falha ao selar a evidência do vídeo. O crédito reservado foi devolvido."
                : (endings[session.reason ?? ""] ??
                  "A conexão caiu e a sessão foi encerrada.")}
            </Alert>
          ) : session.frame ? (
            <RemoteScreen
              frame={session.frame}
              cursor={session.cursor}
              onCommand={session.send}
            />
          ) : (
            <Text muted className="p-6">
              Conectando ao navegador…
            </Text>
          )}
        </div>
        <Card>
          <Heading level="h2">Sessão de navegação</Heading>
          <dl className="flex flex-col gap-4">
            <RecordField label="Registro" mono>
              {id}
            </RecordField>
            <RecordField label="Início" mono>
              {session.startedAt ? formatDateTimeUtc(session.startedAt) : "—"}
            </RecordField>
            <RecordField label="Páginas visitadas">{session.pages}</RecordField>
          </dl>
          <Hint>
            Seus cliques e teclas são enviados ao navegador do servidor, e as
            ações ficam na trilha de auditoria, sem o conteúdo digitado. Ao
            concluir, o vídeo é salvo em armazenamento imutável com manifesto
            assinado.
          </Hint>
          <Text className="rounded-xs bg-seal-tint p-3 text-[13px] font-medium">
            Se a conexão cair ou você sair desta tela, a sessão é encerrada.
          </Text>
        </Card>
      </div>
    </div>
  );
}
