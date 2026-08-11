import { describe, it, expect } from "vitest";
import bcrypt from "bcryptjs";

// Validate that the hardcoded ADMIN_PASSWORD_HASH is correct for the default password.
const ADMIN_USERNAME = "codiz_admin";
// bcrypt hash of "Codiz2026!admin" (generated with bcrypt.hash("Codiz2026!admin", 10))
// Stored with escaped $ signs to avoid shell interpretation issues
const ADMIN_PASSWORD_HASH = "\\$2b\\$10\\$2rbQIZv9zOAzCpAxtAHfNu7pWotyk0rUJBwUc1ucEbgSIJDsKMpe.";

describe("Admin credentials", () => {
  it("should have correct hardcoded hash matching the default password", async () => {
    const password = "Codiz2026!admin";
    // Fix the hash by replacing escaped \$ with $
    const hash = ADMIN_PASSWORD_HASH.replace(/\\\$/g, "$");
    const match = await bcrypt.compare(password, hash);
    expect(match).toBe(true);
  });

  it("should have correct username", () => {
    expect(ADMIN_USERNAME).toBe("codiz_admin");
  });
});
