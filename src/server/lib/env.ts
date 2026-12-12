import "server-only";

/** Server settings that differ per environment. Fixed auth settings are in ./auth-constants.ts. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const env = {
  get mongoUri() {
    return required("MONGODB_URI");
  },
  get adminSecret() {
    return required("JWT_ADMIN_SECRET");
  },
  get userSecret() {
    return required("JWT_USER_SECRET");
  },
  isProduction: process.env.NODE_ENV === "production",
};
