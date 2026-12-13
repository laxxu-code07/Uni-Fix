import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import InfoNotice from "../components/ui/InfoNotice.jsx";
import { Field, SelectField } from "../components/ui/Field.jsx";
import PrimaryButton from "../components/ui/PrimaryButton.jsx";

export default function AdminRegister() {
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    if (values.get("password") !== values.get("confirmPassword")) {
      setMessage("Your passwords do not match.");
      return;
    }
    setMessage("Admin accounts are created through trusted setup; public admin registration is disabled.");
  }

  return (
    <AuthLayout className="registration-content" wide>
      <header className="page-heading">
        <p className="eyebrow">ADMIN ACCOUNT</p>
        <h2>Set up your workspace</h2>
        <p>Create an admin account to coordinate maintenance and support your campus community.</p>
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
        <div className="form-grid">
          <Field id="admin-password" label="Password" name="password" type="password" autoComplete="new-password" minLength={8} placeholder="Create a password" required />
          <Field id="admin-confirm-password" label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} placeholder="Re-enter password" required />
        </div>
        <InfoNotice>Use at least 8 characters with an uppercase letter, a number, and a symbol. Your password stays private.</InfoNotice>
        <label className="agreement-check">
          <input type="checkbox" name="agreement" required />
          <span>By registering, you agree to the campus service guidelines and <Link to="/terms">privacy policy and terms</Link>.</span>
        </label>
        <PrimaryButton type="submit">Create admin account</PrimaryButton>
      </form>

      {message && <p className="form-message" role="status">{message}</p>}
      <p className="auth-footnote">Already registered? <Link to="/login">Login</Link></p>
    </AuthLayout>
  );
}