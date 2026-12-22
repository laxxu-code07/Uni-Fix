import test from "node:test";
import assert from "node:assert/strict";
import { validateRegister } from "../src/utils/validator.js";

const validRegistration = {
  name: "Alex Example",
  email: "alex@example.edu",
  password: "SecurePass123",
};

test("registration accepts student, staff, and admin roles", () => {
  assert.equal(validateRegister({ ...validRegistration, role: "student" }), null);
  assert.equal(validateRegister({ ...validRegistration, role: "staff" }), null);
  assert.equal(validateRegister({ ...validRegistration, role: "admin" }), null);
});

test("public registration defaults to student when role is omitted", () => {
  assert.equal(validateRegister(validRegistration), null);
});

test("registration rejects unknown roles", () => {
  assert.match(
    validateRegister({ ...validRegistration, role: "superuser" }),
    /Role must be student, staff, or admin/,
  );
});
