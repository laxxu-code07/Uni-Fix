const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateOptionalText(value, label, maxLength) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.trim().length > maxLength) {
    return `${label} must be no more than ${maxLength} characters`;
  }
  return null;
}

export function validateRegister(body) {
  const { name, email, password } = body ?? {};
  const role = body?.role ?? "student";

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return "Name, email, and password are required";
  }
  if (name.trim().length < 2 || name.trim().length > 100) {
    return "Name must be between 2 and 100 characters";
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return "Email is not valid";
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    return "Password must be at least 8 characters and no more than 72 bytes";
  }
  if (!["student", "staff", "admin"].includes(role)) {
    return "Role must be student, staff, or admin";
  }

  if (body?.uniqueId !== undefined && body.uniqueId !== null) {
    if (
      typeof body.uniqueId !== "string" ||
      body.uniqueId.trim().length < 1 ||
      body.uniqueId.trim().length > 100
    ) {
      return "Unique ID must be between 1 and 100 characters";
    }
  }
  const phoneError = validateOptionalText(body?.phone, "Phone number", 30);
  if (phoneError) return phoneError;
  const departmentError = validateOptionalText(body?.department, "Department", 100);
  if (departmentError) return departmentError;

  return null;
}

export function validateLogin(body) {
  const { email, password } = body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return "Email and password are required";
  }

  return null;
}
