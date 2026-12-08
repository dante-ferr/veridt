import type { EmailEvent } from '@veridt/events'

export type OutboundEmail = {
  to: string
  subject: string
  text: string
}

type Builder<T extends EmailEvent['type']> = (event: Extract<EmailEvent, { type: T }>, origin: string) => OutboundEmail

const roleLabels = { admin: 'Admin', employee: 'Funcionário', consultant: 'Consultor' } as const

const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

function linkTo(path: string, origin: string, token: string): string {
  const link = new URL(path, origin)
  link.searchParams.set('token', token)
  return link.toString()
}

// One builder per event type: a new email event is a new entry here.
const builders: { [T in EmailEvent['type']]: Builder<T> } = {
  EmailConfirmationRequested: (event, origin) => ({
    to: event.data.email,
    subject: 'Confirme seu e-mail no Veridt',
    text: [
      `Olá, ${event.data.fullName}.`,
      '',
      'Confirme seu e-mail para entrar no Veridt. O link é de uso único e vale 24 horas.',
      '',
      linkTo('/confirm', origin, event.data.token),
    ].join('\n'),
  }),
  PasswordResetRequested: (event, origin) => ({
    to: event.data.email,
    subject: 'Redefina sua senha no Veridt',
    text: [
      `Olá, ${event.data.fullName}.`,
      '',
      'Recebemos um pedido para redefinir sua senha. O link é de uso único e vale 30 minutos.',
      'Se você não pediu, ignore esta mensagem.',
      '',
      linkTo('/reset-password', origin, event.data.token),
    ].join('\n'),
  }),
  OrganizationInviteRequested: (event, origin) => ({
    to: event.data.email,
    subject: `Convite para ${event.data.organizationName} no Veridt`,
    text: [
      'Olá.',
      '',
      `Você foi convidado para a organização ${event.data.organizationName} no Veridt, com o papel de ${roleLabels[event.data.role]}.`,
      `Entre com esta conta e aceite o convite até ${dateFormat.format(new Date(event.data.expiresAt))}. O convite vale 7 dias.`,
      'Se você não esperava este convite, ignore esta mensagem.',
      '',
      linkTo('/invites/accept', origin, event.data.token),
    ].join('\n'),
  }),
}

export function buildMessage(event: EmailEvent, origin: string): OutboundEmail {
  const build = builders[event.type] as Builder<typeof event.type>
  return build(event, origin)
}
