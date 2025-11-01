export class AuthPresenter {
  static presentRegistration(data: {
    user: {
      id: string;
      name: string;
      email: string;
      is_email_verified: boolean;
    };
    verification_token_expires_at: Date;
  }) {
    return {
      user: data.user,
      verification_expires_at: data.verification_token_expires_at,
    };
  }

  static presentLogin(data: {
    user: {
      id: string;
      name: string;
      email: string;
      is_email_verified: boolean;
    };
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }) {
    return {
      user: data.user,
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in: data.expires_in,
    };
  }

  static presentTokens(data: {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }) {
    return data;
  }
}
