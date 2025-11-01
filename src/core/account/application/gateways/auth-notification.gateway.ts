export type VerificationEmailInput = {
  userId: string;
  email: string;
  name: string;
  verificationToken: string;
  expiresAt: Date;
};

export type PasswordResetEmailInput = {
  userId: string;
  email: string;
  name: string;
  resetToken: string;
  expiresAt: Date;
};

export interface AuthNotificationGateway {
  sendVerificationEmail(input: VerificationEmailInput): Promise<void>;
  sendPasswordResetEmail(input: PasswordResetEmailInput): Promise<void>;
}
