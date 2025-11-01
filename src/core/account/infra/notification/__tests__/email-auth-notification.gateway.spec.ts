import { EmailAuthNotificationGateway } from '../email-auth-notification.gateway';
import { EmailSender } from '../../../../shared/application/email/email-sender';

describe('EmailAuthNotificationGateway', () => {
  const send = jest.fn<
    ReturnType<EmailSender['send']>,
    Parameters<EmailSender['send']>
  >();
  const emailSender: EmailSender = {
    send,
  };
  const config = {
    frontendBaseUrl: 'https://app.pingos.test',
  } as const;

  beforeEach(() => {
    send.mockReset();
  });

  it('should send verification email with link', async () => {
    const gateway = new EmailAuthNotificationGateway(emailSender, config);
    const expiresAt = new Date('2024-01-01T12:00:00Z');

    await gateway.sendVerificationEmail({
      userId: 'user-id',
      email: 'user@example.com',
      name: 'User Example',
      verificationToken: 'token-123',
      expiresAt,
    });

    expect(send).toHaveBeenCalledTimes(1);
    const [message] = send.mock.calls[0];
    expect(message.to).toBe('user@example.com');
    expect(message.subject).toMatch(/Confirme seu e-mail/);
    expect(message.html).toContain('token-123');
    expect(message.text).toContain('token-123');
    expect(message.metadata).toMatchObject({
      template: 'verify-email',
      userId: 'user-id',
    });
  });

  it('should send password reset email with link', async () => {
    const gateway = new EmailAuthNotificationGateway(emailSender, config);
    const expiresAt = new Date('2024-01-01T12:00:00Z');

    await gateway.sendPasswordResetEmail({
      userId: 'user-id',
      email: 'user@example.com',
      name: 'User Example',
      resetToken: 'reset-456',
      expiresAt,
    });

    expect(send).toHaveBeenCalledTimes(1);
    const [message] = send.mock.calls[0];
    expect(message.subject).toMatch(/Redefina sua senha/);
    expect(message.html).toContain('reset-456');
    expect(message.text).toContain('reset-456');
    expect(message.metadata).toMatchObject({
      template: 'reset-password',
      userId: 'user-id',
    });
  });
});
