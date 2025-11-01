export type RegisterUserOutput = {
  user: {
    id: string;
    name: string;
    email: string;
    is_email_verified: boolean;
  };
  verification_token_expires_at: Date;
};
