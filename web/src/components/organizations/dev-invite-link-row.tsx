import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api-error";

type DevInviteLinkRowProps = {
  email: string;
  onGenerate: () => Promise<string>;
};

function DevInviteLinkRow({ email, onGenerate }: DevInviteLinkRowProps) {
  const [link, setLink] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function generate() {
    setFailure(null);
    try {
      setLink(await onGenerate());
    } catch (error) {
      setFailure(errorMessage(error));
    }
  }

  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center">
      <span className="min-w-0 text-[15px] leading-[22px] text-ink md:w-64 md:shrink-0">
        {email}
      </span>
      {link ? (
        <Input
          readOnly
          value={link}
          aria-label={`Link de convite para ${email}`}
          className="font-mono text-[13px]"
          onFocus={(event) => event.currentTarget.select()}
        />
      ) : (
        <Button variant="outline" onClick={generate}>
          Gerar link de convite
        </Button>
      )}
      {failure ? <Alert>{failure}</Alert> : null}
    </div>
  );
}

export { DevInviteLinkRow };
