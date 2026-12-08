import { useState } from "react";
import { Button } from "@/components/ui/button";

function ManifestHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-2 rounded-xs bg-seal-tint p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium">
          Hash do manifesto{" "}
          <span className="font-mono text-xs text-seal">SHA-256</span>
        </span>
        <Button
          variant="outline"
          onClick={() =>
            navigator.clipboard.writeText(hash).then(() => setCopied(true))
          }
        >
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
      <code className="font-mono text-[13px] leading-5 break-all">{hash}</code>
    </div>
  );
}

export { ManifestHash };
