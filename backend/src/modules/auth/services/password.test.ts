
import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./password.service.js";

describe("Password Service", () => {
  it("should hash a password", async () => {
    const password = "StudyHub@2026";

    const hashedPassword = await hashPassword(password);

    expect(hashedPassword).not.toBe(password);
    expect(hashedPassword).toContain("$argon2id$");
  });

  it("should verify a correct password", async () => {
    const password = "StudyHub@2026";
    const hashedPassword = await hashPassword(password);

    const result = await verifyPassword(hashedPassword, password);

    expect(result).toBe(true);
  });

  it("should reject an incorrect password", async () => {
    const hashedPassword = await hashPassword("StudyHub@2026");

    const result = await verifyPassword(
      hashedPassword,
      "WrongPassword123"
    );

    expect(result).toBe(false);
  });
});
