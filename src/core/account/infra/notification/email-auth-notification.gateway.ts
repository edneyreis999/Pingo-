import { AuthNotificationGateway } from '../../application/gateways/auth-notification.gateway';
import { EmailSender } from '../../../shared/application/email/email-sender';

export type EmailAuthNotificationGatewayConfig = {
  frontendBaseUrl: string;
  verificationPath?: string;
  resetPath?: string;
  fromName?: string;
};

export class EmailAuthNotificationGateway implements AuthNotificationGateway {
  private readonly verificationPath: string;
  private readonly resetPath: string;
  private readonly fromName: string;

  constructor(
    private readonly emailSender: EmailSender,
    private readonly config: EmailAuthNotificationGatewayConfig,
  ) {
    this.verificationPath = config.verificationPath ?? '/auth/verify-email';
    this.resetPath = config.resetPath ?? '/auth/reset-password';
    this.fromName = config.fromName ?? 'Pingos';
  }

  async sendVerificationEmail({
    email,
    name,
    verificationToken,
    expiresAt,
    userId,
  }: Parameters<AuthNotificationGateway['sendVerificationEmail']>[0]) {
    const link = this.buildUrl(this.verificationPath, verificationToken);
    const subject = 'Confirme seu e-mail - Pingos';
    const html = this.buildHtmlTemplate({
      greeting: `Olá, ${name}!`,
      intro:
        'Recebemos o seu cadastro no Pingos. Confirme o seu endereço de e-mail para começar a usar o app.',
      actionLabel: 'Confirmar e-mail',
      actionUrl: link,
      expiresAt,
    });
    const text = this.buildTextTemplate({
      intro:
        'Recebemos o seu cadastro no Pingos. Confirme o seu endereço de e-mail para começar a usar o app.',
      actionUrl: link,
      expiresAt,
    });

    await this.emailSender.send({
      to: email,
      subject,
      html,
      text,
      metadata: {
        template: 'verify-email',
        userId,
      },
    });
  }

  async sendPasswordResetEmail({
    email,
    name,
    resetToken,
    expiresAt,
    userId,
  }: Parameters<AuthNotificationGateway['sendPasswordResetEmail']>[0]) {
    const link = this.buildUrl(this.resetPath, resetToken);
    const subject = 'Redefina sua senha - Pingos';
    const html = this.buildHtmlTemplate({
      greeting: `Olá, ${name}!`,
      intro:
        'Recebemos um pedido para redefinir a sua senha. Use o botão abaixo para criar uma nova senha.',
      actionLabel: 'Redefinir senha',
      actionUrl: link,
      expiresAt,
      outro:
        'Se você não solicitou a redefinição, ignore este e-mail. Sua senha atual permanecerá ativa.',
    });
    const text = this.buildTextTemplate({
      intro:
        'Recebemos um pedido para redefinir a sua senha. Use o link abaixo para criar uma nova senha.',
      actionUrl: link,
      expiresAt,
      outro:
        'Se você não solicitou a redefinição, ignore este e-mail. Sua senha atual permanecerá ativa.',
    });

    await this.emailSender.send({
      to: email,
      subject,
      html,
      text,
      metadata: {
        template: 'reset-password',
        userId,
      },
    });
  }

  private buildUrl(path: string, token: string): string {
    const url = new URL(path, this.config.frontendBaseUrl);
    url.searchParams.set('token', token);
    return url.toString();
  }

  private buildHtmlTemplate({
    greeting,
    intro,
    actionLabel,
    actionUrl,
    expiresAt,
    outro,
  }: {
    greeting: string;
    intro: string;
    actionLabel: string;
    actionUrl: string;
    expiresAt: Date;
    outro?: string;
  }) {
    const expires = expiresAt.toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });

    return `
      <div style="font-family: Arial, sans-serif; color: #1d1d1d;">
        <p>${greeting}</p>
        <p>${intro}</p>
        <p style="margin: 24px 0;">
          <a href="${actionUrl}" style="background-color: #4f46e5; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
            ${actionLabel}
          </a>
        </p>
        <p>Este link expira em <strong>${expires}</strong>.</p>
        ${outro ? `<p>${outro}</p>` : ''}
        <p>Abraços,<br />${this.fromName}</p>
      </div>
    `;
  }

  private buildTextTemplate({
    intro,
    actionUrl,
    expiresAt,
    outro,
  }: {
    intro: string;
    actionUrl: string;
    expiresAt: Date;
    outro?: string;
  }) {
    const expires = expiresAt.toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });

    return [
      intro,
      '',
      `Link: ${actionUrl}`,
      `Este link expira em: ${expires}.`,
      outro ?? '',
      '',
      `Abraços,\n${this.fromName}`,
    ]
      .filter(Boolean)
      .join('\n');
  }
}
