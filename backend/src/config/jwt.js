// Configuration centralisée pour JWT
export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "24h"; // Token valide 24h

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET must be defined in environment variables");
}
