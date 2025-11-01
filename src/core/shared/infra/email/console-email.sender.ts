import { Logger } from '@nestjs/common';
import {
  EmailMessage,
  EmailSender,
} from '../../application/email/email-sender';

export class ConsoleEmailSender implements EmailSender {
  private readonly logger = new Logger(ConsoleEmailSender.name);

  async send(message: EmailMessage): Promise<void> {
    this.logger.log({
      message: 'email.send.console',
      to: message.to,
      subject: message.subject,
      metadata: message.metadata,
    });
  }
}
