import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerAccount } from "../api/authApi.js";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import InfoNotice from "../components/ui/InfoNotice.jsx";
import { Field, SelectField } from "../components/ui/Field.jsx";
import PrimaryButton from "../components/ui/PrimaryButton.jsx";
import ProfilePictureField from "../components/ui/ProfilePictureField.jsx";

export default function AdminRegister() {
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [adminUniqueId] = useState(() => {
    const randomValue = new Uint32Array(1);
    window.crypto.getRandomValues(randomValue);
    return String(10000000 + (randomValue[0] % 90000000));
  });
  const navigate = useNavigate();

  function clearFieldError(event) {
    const fieldName = event.target.name;
    if (!fieldName) return;
    setFieldErrors((current) => {
      if (!current[fieldName]) return current;
      const next = { ...current };
      delete next[fieldName];
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");
    const errors = {};

    if (!name) errors.name = "Enter your full name.";
    else if (name.length < 2 || name.length > 100) errors.name = "Your name must be between 2 and 100 characters.";
    if (!email) errors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
    if (!password) errors.password = "Enter a password.";
    else if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      errors.password = "Use at least 8 characters and no more than 72 bytes.";
    }
    if (!confirmPassword) errors.confirmPassword = "Confirm your password.";
    else if (password !== confirmPassword) errors.confirmPassword = "Your passwords do not match.";
    if (!values.get("agreement")) errors.agreement = "Accept the service guidelines and terms to register.";

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const details = new FormData();
      for (const key of ["name", "email", "password", "uniqueId", "phone", "department", "profilePicture"]) {
        const value = values.get(key);
        if (value !== null && value !== "") details.append(key, value);
      }
      details.append("role", "admin");
      await registerAccount(details);

      navigate("/login", {
        replace: true,
        state: { notice: "Your admin account was created. Please log in to continue." },
      });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout className="registration-content" wide>
      <header className="page-heading">
        <p className="eyebrow">ADMIN ACCOUNT</p>
        <h2>Set up your workspace</h2>
        <p>A random numeric ID is assigned to each admin account.</p>
      </header>

      <form className="form-stack registration-form" onSubmit={handleSubmit} onChange={clearFieldError} noValidate>
        <div className="form-grid">
          <Field id="admin-name" label="Full name" name="name" placeholder="Enter your name" autoComplete="name" minLength={2} required error={fieldErrors.name} />
          <Field id="admin-phone" label="Phone number" name="phone" type="tel" placeholder="Enter phone number" autoComplete="tel" />
        </div>
        <Field id="admin-email" label="Work email" name="email" type="email" placeholder="name@campus.edu" autoComplete="email" required error={fieldErrors.email} />
        <ProfilePictureField id="admin-profile-picture" label="Profile picture (optional)" />
        <SelectField id="admin-department" label="Department" name="department" defaultValue="Campus Administration">
          <option>Campus Administration</option>
          <option>Facilities and Maintenance</option>
          <option>Student Services</option>
        </SelectField>
        <Field id="admin-unique-id" label="Admin ID (generated)" name="uniqueId" value={adminUniqueId} readOnly />
        <div className="form-grid">
          <Field id="admin-password" label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Create a password" required error={fieldErrors.password} />
          <Field id="admin-confirm-password" label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Re-enter password" required error={fieldErrors.confirmPassword} />
        </div>
        <InfoNotice>Use at least 8 characters. Your numeric Admin ID is generated automatically.</InfoNotice>
        <label className="agreement-check">
          <input type="checkbox" name="agreement" required aria-invalid={fieldErrors.agreement ? "true" : undefined} aria-describedby={fieldErrors.agreement ? "admin-agreement-error" : undefined} />
          <span>By registering, you agree to the campus service guidelines and <Link to="/terms">privacy policy and terms</Link>.</span>
        </label>
        {fieldErrors.agreement && <p className="field-error" id="admin-agreement-error" role="alert">{fieldErrors.agreement}</p>}
        <PrimaryButton type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create admin account"}</PrimaryButton>
      </form>

      {message && <p className="form-message" role="alert">{message}</p>}
      <p className="auth-footnote">Already registered? <Link to="/login">Login</Link></p>
      <p className="auth-footnote secondary-footnote"><Link to="/terms">Terms and Conditions</Link><span> · </span><Link to="/">Back to welcome</Link></p>
    </AuthLayout>
  );
}
