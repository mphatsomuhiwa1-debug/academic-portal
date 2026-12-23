
import { SignJWT, jwtVerify } from "jose";

const secret = process.env.JWT_ACCESS_SECRET;

if (!secret || secret.length < 32) {
  throw new Error(
    "JWT_ACCESS_SECRET must be configured with at least 32 characters."
  );
}

const secretKey = new TextEncoder().encode(secret);

const ACCESS_TOKEN_LIFETIME = "15m";

export interface AccessTokenPayload {
  userId: string;
  sessionId: string;
}

export async function createAccessToken(
  payload: AccessTokenPayload
): Promise<string> {
  return new SignJWT({
    sessionId: payload.sessionId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_LIFETIME)
    .setIssuer("study-hub-api")
    .setAudience("study-hub")
    .sign(secretKey);
}

export async function verifyAccessToken(
  token: string
): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: "study-hub-api",
      audience: "study-hub",
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.sessionId !== "string"
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      sessionId: payload.sessionId,
    };
  } catch {
    return null;
  }
}
