import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerAccount } from "../api/authApi.js";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import InfoNotice from "../components/ui/InfoNotice.jsx";
import { Field, SelectField } from "../components/ui/Field.jsx";
import PrimaryButton from "../components/ui/PrimaryButton.jsx";
import ProfilePictureField from "../components/ui/ProfilePictureField.jsx";

export default function Register() {
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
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
    const uniqueId = String(values.get("uniqueId") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const confirmPassword = String(values.get("confirmPassword") ?? "");
    const profilePicture = values.get("profilePicture");
    const errors = {};

    if (!uniqueId) errors.uniqueId = "Enter the Unique ID assigned by your campus.";
    if (!name) errors.name = "Enter your full name.";
    else if (name.length < 2 || name.length > 100) errors.name = "Your name must be between 2 and 100 characters.";
    if (!email) errors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
    if (!(profilePicture instanceof File) || profilePicture.size === 0) errors.profilePicture = "A profile picture is required.";
    if (!values.get("department")) errors.department = "Select your department.";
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
      for (const key of ["name", "email", "password", "role", "uniqueId", "phone", "department", "profilePicture"]) {
        const value = values.get(key);
        if (value !== null && value !== "") details.append(key, value);
      }
      await registerAccount(details);

      navigate("/login", {
        replace: true,
        state: { notice: "Your account was created. Please log in to continue." },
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
        <p className="eyebrow">JOIN YOUR CAMPUS</p>
        <h2>Create your account</h2>
        <p>Use the one-time ID assigned to your campus account.</p>
      </header>

      <form className="form-stack registration-form" onSubmit={handleSubmit} onChange={clearFieldError} noValidate>
        <div className="form-grid">
          <SelectField id="account-type" label="Account type" name="role" defaultValue="student" required>
            <option value="student">Student</option>
            <option value="staff">Staff</option>
          </SelectField>
          <Field id="unique-id" label="Unique ID" name="uniqueId" placeholder="Enter a Unique ID" autoComplete="off" required error={fieldErrors.uniqueId} />
        </div>

        <p className="field-hint">Enter the one-time Unique ID assigned by your campus administrator.</p>
        <InfoNotice>Register with the details that match your campus account.</InfoNotice>

        <div className="form-grid">
          <Field id="full-name" label="Full name" name="name" placeholder="Enter your name" autoComplete="name" minLength={2} required error={fieldErrors.name} />
          <Field id="phone-number" label="Phone number" name="phone" type="tel" placeholder="Enter phone number" autoComplete="tel" />
        </div>
        <Field id="register-email" label="Email address" name="email" type="email" placeholder="Enter your campus email" autoComplete="email" required error={fieldErrors.email} />
        <ProfilePictureField id="register-profile-picture" label="Profile picture (required)" required error={fieldErrors.profilePicture} />
        <SelectField id="department" label="Department" name="department" defaultValue="" required error={fieldErrors.department}>
          <option value="" disabled>Select department</option>
          <option>Campus Administration</option>
          <option>Academic Department</option>
          <option>Student Services</option>
          <option>Facilities and Maintenance</option>
          <option>Other</option>
        </SelectField>
        <div className="form-grid">
          <Field id="register-password" label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Create a password" required error={fieldErrors.password} />
          <Field id="confirm-password" label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Re-enter password" required error={fieldErrors.confirmPassword} />
        </div>
        <p className="field-hint">Use at least 8 characters. Both passwords must match.</p>
        <label className="agreement-check">
          <input type="checkbox" name="agreement" required aria-invalid={fieldErrors.agreement ? "true" : undefined} aria-describedby={fieldErrors.agreement ? "agreement-error" : undefined} />
          <span>By registering, you agree to the campus service guidelines and <Link to="/terms">privacy policy and terms</Link>.</span>
        </label>
        {fieldErrors.agreement && <p className="field-error" id="agreement-error" role="alert">{fieldErrors.agreement}</p>}
        <PrimaryButton type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Validate ID & create account"}</PrimaryButton>
      </form>

      {message && <p className="form-message" role="alert">{message}</p>}
      <p className="auth-footnote">Already have an account? <Link to="/login">Login</Link></p>
    </AuthLayout>
  );
}
