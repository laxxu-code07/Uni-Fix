import { timingSafeEqual } from "node:crypto";

export function isValidAdminRegistrationKey(suppliedKey, configuredKey = process.env.ADMIN_REGISTRATION_KEY) {
  if (!configuredKey || typeof suppliedKey !== "string") return false;

  const supplied = Buffer.from(suppliedKey, "utf8");
  const expected = Buffer.from(configuredKey, "utf8");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}