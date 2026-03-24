export type AuthUser = {
  id?: number | string;
  name?: string;
  email?: string;
  [key: string]: unknown;
};

export type AuthSession = {
  token: string | null;
  user: AuthUser | null;
  raw: unknown;
};
