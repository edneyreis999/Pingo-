import nodemailer from 'nodemailer';
import { EmailMessage } from '../../../application/email/email-sender';
import {
  EmailSendFailedError,
  NodemailerEmailSender,
} from '../nodemailer-email.sender';

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

const createTransportMock = nodemailer.createTransport as jest.Mock;

describe('NodemailerEmailSender', () => {
  const baseMessage: EmailMessage = {
    to: 'user@example.com',
    subject: 'Subject',
    html: '<p>Hello</p>',
    text: 'Hello',
  };

  const buildTransport = () => {
    const sendMail = jest.fn();
    const verify = jest.fn().mockResolvedValue(true);
    createTransportMock.mockReturnValue({
      sendMail,
      verify,
    });
    return { sendMail, verify };
  };

  beforeEach(() => {
    jest.useRealTimers();
    createTransportMock.mockReset();
  });

  it('sends an email using nodemailer when enabled', async () => {
    const { sendMail, verify } = buildTransport();
    sendMail.mockResolvedValue({ messageId: '123' });

    const sender = new NodemailerEmailSender({
      host: 'smtp.gmail.com',
      port: 587,
      user: 'user@gmail.com',
      password: 'app-password',
    });

    await sender.send({
      ...baseMessage,
      metadata: { requestId: 'req-123' },
    });

    expect(verify).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: baseMessage.to,
        subject: baseMessage.subject,
        html: baseMessage.html,
        text: baseMessage.text,
      }),
    );
  });

  it('retries sending and falls back when available', async () => {
    const { sendMail } = buildTransport();
    sendMail.mockRejectedValue(new Error('SMTP unavailable'));

    const fallback = {
      send: jest.fn().mockResolvedValue(undefined),
    };

    const sender = new NodemailerEmailSender({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user: 'user@gmail.com',
      password: 'app-password',
      maxRetries: 1,
      retryDelayMs: 0,
      fallbackSender: fallback,
    });

    await expect(async () =>
      sender.send({
        ...baseMessage,
        metadata: { template: 'verify-email' },
      }),
    ).rejects.toBeInstanceOf(EmailSendFailedError);

    expect(sendMail).toHaveBeenCalledTimes(2);
    expect(fallback.send).toHaveBeenCalledTimes(1);
    expect(fallback.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: baseMessage.to,
        subject: baseMessage.subject,
      }),
    );
  });

  it('skips nodemailer when disabled and uses fallback', async () => {
    const fallback = {
      send: jest.fn().mockResolvedValue(undefined),
    };

    const sender = new NodemailerEmailSender({
      host: 'smtp.gmail.com',
      port: 587,
      user: 'user@gmail.com',
      password: 'app-password',
      enabled: false,
      fallbackSender: fallback,
    });

    await sender.send(baseMessage);

    expect(createTransportMock).not.toHaveBeenCalled();
    expect(fallback.send).toHaveBeenCalledTimes(1);
  });
});
