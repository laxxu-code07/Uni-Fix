import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerAccount } from "../api/authApi.js";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import InfoNotice from "../components/ui/InfoNotice.jsx";
import { Field, SelectField } from "../components/ui/Field.jsx";
import PrimaryButton from "../components/ui/PrimaryButton.jsx";

export default function AdminRegister() {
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
      await registerAccount({
        name: values.get("name"),
        email: values.get("email"),
        password: values.get("password"),
        role: "admin",
        adminRegistrationKey: values.get("adminRegistrationKey"),
        phone: values.get("phone"),
        department: values.get("department"),
      });

      navigate("/login?role=admin", {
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
        <p>Create an admin account using the registration key provided for this demo.</p>
      </header>

      <form className="form-stack registration-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <Field id="admin-name" label="Full name" name="name" placeholder="Enter your name" autoComplete="name" minLength={2} required />
          <Field id="admin-phone" label="Phone number" name="phone" type="tel" placeholder="Enter phone number" autoComplete="tel" />
        </div>
        <Field id="admin-email" label="Work email" name="email" type="email" placeholder="name@campus.edu" autoComplete="email" required />
        <SelectField id="admin-department" label="Department" name="department" defaultValue="Campus Administration">
          <option>Campus Administration</option>
          <option>Facilities and Maintenance</option>
          <option>Student Services</option>
        </SelectField>
        <Field id="admin-registration-key" label="Admin registration key" name="adminRegistrationKey" type="password" autoComplete="off" placeholder="Enter the demo registration key" required />
        <div className="form-grid">
          <Field id="admin-password" label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Create a password" required />
          <Field id="admin-confirm-password" label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Re-enter password" required />
        </div>
        <InfoNotice>Use at least 8 characters. The registration key is checked by the API and is not stored with your account.</InfoNotice>
        <label className="agreement-check">
          <input type="checkbox" name="agreement" required />
          <span>By registering, you agree to the campus service guidelines and <Link to="/terms">privacy policy and terms</Link>.</span>
        </label>
        <PrimaryButton type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create admin account"}</PrimaryButton>
      </form>

      {message && <p className="form-message" role="alert">{message}</p>}
      <p className="auth-footnote">Already registered? <Link to="/login?role=admin">Login</Link></p>
      <p className="auth-footnote secondary-footnote"><Link to="/terms">Terms and Conditions</Link><span> · </span><Link to="/">Back to welcome</Link></p>
    </AuthLayout>
  );
}
