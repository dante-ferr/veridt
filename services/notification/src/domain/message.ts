import type { CaptureCompletedEvent, EmailEvent } from '@veridt/events'

export type OutboundEmail = {
  to: string
  subject: string
  text: string
  html?: string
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

export function completionMessage(
  event: CaptureCompletedEvent,
  contact: { fullName: string; email: string },
  origin: string,
): OutboundEmail {
  const { recordId, title, url, kind, finishedAt, manifestHash } = event.data
  const greeting = `Olá, ${contact.fullName.split(' ')[0]}. O registro abaixo foi concluído.`
  const keep = 'Ele serve como comprovante externo, com data, para conferir depois que a evidência não mudou.'
  const footer = 'Você recebeu esta mensagem porque iniciou um registro no Veridit. Mensagem automática, não responda.'
  const fields: [string, string][] = [
    ['Título', title],
    ['Id do registro', recordId],
    ['Tipo', kind === 'screenshot' ? 'Captura de tela' : 'Vídeo de navegação'],
    ['Fim', `${finishedAt.slice(0, 19).replace('T', ' ')} UTC`],
    ['Endereço do site', url],
  ]
  const link = new URL(`/records/${recordId}`, origin).toString()
  return {
    to: contact.email,
    subject: `Registro concluído: ${title}`,
    text: [
      greeting,
      '',
      ...fields.map(([label, value]) => `${label}: ${value}`),
      '',
      `Hash do manifesto (SHA-256): ${manifestHash}`,
      '',
      `Guarde este e-mail. ${keep}`,
      '',
      link,
      '',
      footer,
    ].join('\n'),
    html: `<!doctype html>
<html lang="pt-BR"><body style="margin:0;padding:32px 16px;background:#f6f4ef;color:#1b2430;font-family:'IBM Plex Sans','Segoe UI',sans-serif;font-size:14px">
<div style="max-width:590px;margin:0 auto;padding:32px;background:#ffffff;border:1px solid #d6d2c8;border-radius:4px">
<p style="font-size:20px;font-weight:600;margin:0 0 24px">Veridit</p>
<h1 style="font-size:24px;margin:0 0 16px">Sua captura foi concluída</h1>
<p style="font-size:16px">${escapeHtml(greeting)}</p>
<table style="border-collapse:collapse;margin:16px 0">${fields
      .map(
        ([label, value]) =>
          `<tr><td style="padding:4px 24px 4px 0;color:#5b6573;vertical-align:top;white-space:nowrap">${label}</td><td style="padding:4px 0;word-break:break-all">${escapeHtml(value)}</td></tr>`,
      )
      .join('')}</table>
<div style="background:#dceae9;border-radius:4px;padding:12px 16px">
<div style="font-weight:600">Hash do manifesto <span style="color:#0f4c5c;font-weight:400">SHA-256</span></div>
<div style="font-family:'IBM Plex Mono',monospace;word-break:break-all;margin-top:6px">${manifestHash}</div>
</div>
<p><strong>Guarde este e-mail.</strong> ${keep}</p>
<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#0f4c5c;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:4px">Ver registro</a></p>
<p style="color:#5b6573;font-size:12px;margin:0">Por segurança, o link pede login.</p>
</div>
<p style="max-width:590px;margin:16px auto 0;text-align:center;color:#5b6573;font-size:12px">${footer}</p>
</body></html>`,
  }
}

// Title, URL and name come from users.
function escapeHtml(value: string): string {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return value.replace(/[&<>"']/g, (char) => entities[char] ?? char)
}
