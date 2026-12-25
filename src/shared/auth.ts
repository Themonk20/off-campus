export type AuthMode = "signup" | "login";

export type AuthState = { kind: "error" | "success"; message: string } | null;

export const NEW_PASSWORD_PATTERN = "(?=.*[A-Za-z])(?=.*[0-9]).{8,}";
export const PASSWORD_HINT = "Use 8 or more characters with a mix of letters and numbers.";
