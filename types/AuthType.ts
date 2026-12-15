/** Credentials sent to `POST /login`. */
export interface LoginPayload {
  email: string;
  password: string;
}

/** Token returned by `POST /login` and `POST /refresh`. */
export interface AuthTokenType {
  access_token: string;
  token_type: string;
  /** Lifetime of the token in seconds. */
  expires_in: number;
}
