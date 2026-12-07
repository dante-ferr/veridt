import { Alert } from "@/components/ui/alert";
import { Text } from "@/components/ui/text";

type QueryFeedbackProps = {
  pending: boolean;
  pendingLabel: string;
  errorText?: string;
};

function QueryFeedback({ pending, pendingLabel, errorText }: QueryFeedbackProps) {
  return (
    <>
      {pending ? <Text muted>{pendingLabel}</Text> : null}
      {errorText ? <Alert>{errorText}</Alert> : null}
    </>
  );
}

export { QueryFeedback };
