export type VerifyEmailOutput = {
  user: {
    id: string;
    email: string;
    is_email_verified: boolean;
    verified_at: Date;
  };
};
