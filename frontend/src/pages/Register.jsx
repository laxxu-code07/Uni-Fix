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
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    const values = new FormData(event.currentTarget);
    if (values.get("password") !== values.get("confirmPassword")) {
      setMessage("Your passwords do not match.");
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

      <form className="form-stack registration-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <SelectField id="account-type" label="Account type" name="role" defaultValue="student" required>
            <option value="student">Student</option>
            <option value="staff">Staff</option>
          </SelectField>
          <Field id="unique-id" label="Unique ID" name="uniqueId" placeholder="Enter a Unique ID" autoComplete="off" required />
        </div>

        <p className="field-hint">For this prototype, enter any unused ID. It is not checked against campus records.</p>
        <InfoNotice>Register with the details that match your campus account.</InfoNotice>

        <div className="form-grid">
          <Field id="full-name" label="Full name" name="name" placeholder="Enter your name" autoComplete="name" minLength={2} required />
          <Field id="phone-number" label="Phone number" name="phone" type="tel" placeholder="Enter phone number" autoComplete="tel" />
        </div>
        <Field id="register-email" label="Email address" name="email" type="email" placeholder="Enter your campus email" autoComplete="email" required />
        <ProfilePictureField id="register-profile-picture" label="Profile picture (required)" required />
        <SelectField id="department" label="Department" name="department" defaultValue="" required>
          <option value="" disabled>Select department</option>
          <option>Campus Administration</option>
          <option>Academic Department</option>
          <option>Student Services</option>
          <option>Facilities and Maintenance</option>
          <option>Other</option>
        </SelectField>
        <div className="form-grid">
          <Field id="register-password" label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Create a password" required />
          <Field id="confirm-password" label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Re-enter password" required />
        </div>
        <p className="field-hint">Use at least 8 characters. Both passwords must match.</p>
        <label className="agreement-check">
          <input type="checkbox" name="agreement" required />
          <span>By registering, you agree to the campus service guidelines and <Link to="/terms">privacy policy and terms</Link>.</span>
        </label>
        <PrimaryButton type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Validate ID & create account"}</PrimaryButton>
      </form>

      {message && <p className="form-message" role="alert">{message}</p>}
      <p className="auth-footnote">Already have an account? <Link to="/login">Login</Link></p>
    </AuthLayout>
  );
}
