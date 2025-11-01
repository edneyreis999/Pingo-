export type GeneratedToken = {
  token: string;
  token_hash: string;
  expires_at: Date;
};

export type GenerateTokenOptions = {
  expiresInSeconds: number;
  size?: number;
};

export interface RandomTokenGenerator {
  generate(options: GenerateTokenOptions): Promise<GeneratedToken>;
  hash(token: string): string;
}
