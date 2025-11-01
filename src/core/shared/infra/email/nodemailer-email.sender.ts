import { Logger } from '@nestjs/common';
import nodemailer, { Transporter } from 'nodemailer';
import {
  EmailMessage,
  EmailSender,
  EmailMessageMetadata,
} from '../../application/email/email-sender';

export class EmailSendFailedError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'EmailSendFailedError';
  }
}

export type NodemailerEmailSenderOptions = {
  host: string;
  port: number;
  user: string;
  password: string;
  secure?: boolean;
  defaultFrom?: string;
  rejectUnauthorized?: boolean;
  maxRetries?: number;
  retryDelayMs?: number;
  enabled?: boolean;
  fallbackSender?: EmailSender;
};

type SendContext = {
  metadata?: EmailMessageMetadata;
  attempt: number;
};

export class NodemailerEmailSender implements EmailSender {
  private readonly logger = new Logger(NodemailerEmailSender.name);
  private readonly enabled: boolean;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly fallbackSender?: EmailSender;
  private readonly transporter: Transporter | null;
  private transportVerified = false;
  private verifyingTransport?: Promise<void>;

  constructor(private readonly options: NodemailerEmailSenderOptions) {
    this.enabled = options.enabled ?? true;
    this.maxRetries = options.maxRetries ?? 2;
    this.retryDelayMs = options.retryDelayMs ?? 1500;
    this.fallbackSender = options.fallbackSender;

    if (!this.enabled) {
      this.transporter = null;
      this.logger.warn(
        'Email notifications disabled. Falling back to configured fallback sender if available.',
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: options.host,
      port: options.port,
      secure: options.secure ?? options.port === 465,
      auth: {
        user: options.user,
        pass: options.password,
      },
      tls: {
        rejectUnauthorized: options.rejectUnauthorized ?? true,
      },
    });
  }

  async send(message: EmailMessage): Promise<void> {
    if (!this.enabled || !this.transporter) {
      await this.handleDisabled(message);
      return;
    }

    await this.ensureTransportVerified();

    let attempt = 0;
    let lastError: unknown;
    const totalAttempts = this.maxRetries + 1;

    while (attempt < totalAttempts) {
      attempt += 1;
      try {
        const info = await this.transporter.sendMail({
          from: this.options.defaultFrom ?? this.options.user,
          to: message.to,
          subject: message.subject,
          html: message.html,
          text: message.text,
        });

        this.logger.log({
          message: 'email.send.success',
          to: message.to,
          transport: 'nodemailer',
          messageId: info.messageId,
          attempt,
          metadata: this.enrichMetadata(message.metadata, {
            attempt,
            transport: 'nodemailer',
          }),
        });

        return;
      } catch (error) {
        lastError = error;
        this.logger.error(
          this.buildErrorLogPayload(message, {
            metadata: message.metadata,
            attempt,
          }),
          error instanceof Error ? error.stack : undefined,
        );

        if (attempt < totalAttempts) {
          await this.delay(this.retryDelayMs * attempt);
        }
      }
    }

    await this.handleFailure(message, lastError);
  }

  private async ensureTransportVerified() {
    if (this.transportVerified || !this.transporter) {
      return;
    }

    if (!this.verifyingTransport) {
      this.verifyingTransport = this.transporter
        .verify()
        .then(() => {
          this.transportVerified = true;
          this.logger.log('SMTP transport verified successfully.');
        })
        .catch((error) => {
          this.logger.error(
            {
              message: 'email.transport.verify.failed',
              error: error instanceof Error ? error.message : String(error),
            },
            error instanceof Error ? error.stack : undefined,
          );
          throw error;
        })
        .finally(() => {
          this.verifyingTransport = undefined;
        });
    }

    await this.verifyingTransport;
  }

  private async handleDisabled(message: EmailMessage) {
    this.logger.log({
      message: 'email.send.disabled',
      to: message.to,
      metadata: this.enrichMetadata(message.metadata, {
        transport: 'disabled',
      }),
    });

    if (this.fallbackSender) {
      await this.fallbackSender.send({
        ...message,
        metadata: this.enrichMetadata(message.metadata, {
          transport: 'disabled',
          fallback: 'fallback-sender',
        }),
      });
    }
  }

  private async handleFailure(message: EmailMessage, error: unknown) {
    this.logger.error(
      this.buildErrorLogPayload(message, {
        metadata: message.metadata,
        attempt: this.maxRetries + 1,
      }),
      error instanceof Error ? error.stack : undefined,
    );

    if (this.fallbackSender) {
      this.logger.warn({
        message: 'email.send.fallback',
        to: message.to,
        metadata: this.enrichMetadata(message.metadata, {
          transport: 'nodemailer',
          fallback: 'fallback-sender',
        }),
      });

      try {
        await this.fallbackSender.send({
          ...message,
          metadata: this.enrichMetadata(message.metadata, {
            transport: 'nodemailer',
            fallback: 'fallback-sender',
          }),
        });
      } catch (fallbackError) {
        this.logger.error(
          {
            message: 'email.send.fallback.failed',
            to: message.to,
            metadata: this.enrichMetadata(message.metadata, {
              transport: 'nodemailer',
              fallback: 'fallback-sender',
            }),
            error:
              fallbackError instanceof Error
                ? fallbackError.message
                : String(fallbackError),
          },
          fallbackError instanceof Error ? fallbackError.stack : undefined,
        );
      }
    }

    throw new EmailSendFailedError('Failed to send email after retries.', error);
  }

  private buildErrorLogPayload(
    message: EmailMessage,
    context: SendContext,
  ) {
    return {
      message: 'email.send.error',
      to: message.to,
      attempt: context.attempt,
      metadata: this.enrichMetadata(message.metadata, {
        attempt: context.attempt,
        transport: 'nodemailer',
      }),
    };
  }

  private enrichMetadata(
    metadata: EmailMessageMetadata | undefined,
    extra: Partial<EmailMessageMetadata>,
  ): EmailMessageMetadata {
    return {
      ...(metadata ?? {}),
      ...extra,
    };
  }

  private async delay(ms: number): Promise<void> {
    if (ms <= 0) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, ms));
  }
}
