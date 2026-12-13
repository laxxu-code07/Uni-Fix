import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import InfoNotice from "../components/ui/InfoNotice.jsx";
import { Field } from "../components/ui/Field.jsx";
import PrimaryButton from "../components/ui/PrimaryButton.jsx";

export default function Login() {
  const [role, setRole] = useState("student");
  const [message, setMessage] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    setMessage("The login form is ready. Backend connection is planned for Sprint 3.");
  }

  return (
    <AuthLayout className="login-content">
      <header className="page-heading">
        <p className="eyebrow">WELCOME BACK</p>
        <h2>Login to UniFix</h2>
        <p>Your next campus fix starts here. Choose your workspace to continue.</p>
      </header>

      <div className="role-tabs" role="group" aria-label="Choose account type">
        <button type="button" className={role === "student" ? "selected" : ""} onClick={() => setRole("student")} aria-pressed={role === "student"}>
          Student / Staff
        </button>
        <button type="button" className={role === "admin" ? "selected" : ""} onClick={() => setRole("admin")} aria-pressed={role === "admin"}>
          Admin
        </button>
      </div>

      <InfoNotice>
        {role === "student"
          ? "Student / Staff login opens your personal dashboard."
          : "Admin login opens the administration workspace."}
      </InfoNotice>

      <form className="form-stack login-form" onSubmit={handleSubmit}>
        <Field id="login-email" label={role === "admin" ? "Work email" : "Email address"} type="email" name="email" autoComplete="email" placeholder="name@campus.edu" required />
        <Field id="login-password" label="Password" type="password" name="password" autoComplete="current-password" placeholder="Enter your password" required />

        <div className="login-options">
          <label className="check-label"><input type="checkbox" name="remember" /> <span>Remember me</span></label>
          <button className="text-button" type="button" onClick={() => setMessage("Password recovery will be added in a later sprint.")}>Forgot password?</button>
        </div>

        <PrimaryButton type="submit">Login</PrimaryButton>
      </form>

      {message && <p className="form-message" role="status">{message}</p>}
      <p className="auth-footnote">Don’t have an account? <Link to="/register">Register as Student / Staff</Link></p>
      <p className="auth-footnote secondary-footnote"><Link to="/register/admin">Admin registration</Link><span> · </span><Link to="/">Back to welcome</Link></p>
    </AuthLayout>
  );
}