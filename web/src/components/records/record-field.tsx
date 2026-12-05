import type { ReactNode } from "react";
import { cn } from "cn";

function RecordField({
  label,
  children,
  mono = false,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  mono?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={cn(wide && "sm:col-span-2")}>
      <dt className="text-[13px] leading-5 text-ink-muted">{label}</dt>
      <dd
        className={cn(
          "break-all",
          mono ? "font-mono text-[13px] leading-5" : "text-[15px] leading-6",
        )}
      >
        {children}
      </dd>
    </div>
  );
}

export { RecordField };
