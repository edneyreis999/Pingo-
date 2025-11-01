export type LoginUserOutput = {
  user: {
    id: string;
    name: string;
    email: string;
    is_email_verified: boolean;
  };
  access_token: string;
  refresh_token: string;
  expires_in: number;
};
