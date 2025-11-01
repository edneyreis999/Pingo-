export type EmailMessageMetadata = {
  requestId?: string;
  template?: string;
  userId?: string;
  attempt?: number;
  transport?: string;
  fallback?: string;
};

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  metadata?: EmailMessageMetadata;
};

export interface EmailSender {
  send(message: EmailMessage): Promise<void>;
}
