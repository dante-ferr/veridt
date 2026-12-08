import { Alert } from "@/components/ui/alert";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { TextLink } from "@/components/ui/text-link";

type InviteNoticeProps = {
  title: string;
  description?: string;
  failed?: boolean;
  linkTo: string;
  linkLabel: string;
};

function InviteNotice({
  title,
  description,
  failed = false,
  linkTo,
  linkLabel,
}: InviteNoticeProps) {
  return (
    <>
      <Heading>{title}</Heading>
      {description && failed ? <Alert>{description}</Alert> : null}
      {description && !failed ? <Text muted>{description}</Text> : null}
      <TextLink size="md" to={linkTo}>
        {linkLabel}
      </TextLink>
    </>
  );
}

export { InviteNotice };
