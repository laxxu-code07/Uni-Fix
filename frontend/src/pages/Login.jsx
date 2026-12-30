import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginAccount, logoutAccount } from "../api/authApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import AuthLayout from "../components/layout/AuthLayout.jsx";
import InfoNotice from "../components/ui/InfoNotice.jsx";
import { Field } from "../components/ui/Field.jsx";
import PrimaryButton from "../components/ui/PrimaryButton.jsx";

export default function Login() {
  const location = useLocation();
  const [message, setMessage] = useState(location.state?.notice ?? "");
  const [messageType, setMessageType] = useState(location.state?.notice ? "success" : "error");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { setUser } = useAuth();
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
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setMessageType("error");
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const errors = {};

    if (!email) errors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
    if (!password) errors.password = "Enter your password.";

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setUser(null);

    try {
      const result = await loginAccount({ email, password });
      if (!result.user || !["student", "staff", "admin"].includes(result.user.role)) {
        await logoutAccount().catch(() => {});
        throw new Error("The login response did not include a valid account role. Please try again.");
      }

      setUser(result.user);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setUser(null);
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout className="login-content">
      <header className="page-heading">
        <p className="eyebrow">WELCOME BACK</p>
        <h2>Login to UniFix</h2>
        <p>Use your Uni-Fix account to continue to your workspace.</p>
      </header>

      <InfoNotice>Students, staff, and admins all sign in here. Your account role determines the workspace access you receive.</InfoNotice>

      <form className="form-stack login-form" onSubmit={handleSubmit} onChange={clearFieldError} noValidate>
        <Field id="login-email" label="Email address" type="email" name="email" autoComplete="email" placeholder="name@campus.edu" required error={fieldErrors.email} />
        <Field id="login-password" label="Password" type="password" name="password" autoComplete="current-password" placeholder="Enter your password" required error={fieldErrors.password} />

        <div className="login-options">
          <label className="check-label"><input type="checkbox" name="remember" /> <span>Remember me</span></label>
          <button className="text-button" type="button" onClick={() => { setMessageType("error"); setMessage("Password recovery will be added in a later sprint."); }}>Forgot password?</button>
        </div>

        <PrimaryButton type="submit" disabled={submitting}>{submitting ? "Logging in…" : "Login"}</PrimaryButton>
      </form>

      {message && <p className="form-message" role={messageType === "success" ? "status" : "alert"}>{message}</p>}
      <p className="auth-footnote">Don’t have an account? <Link to="/register">Register as Student / Staff</Link></p>
      <p className="auth-footnote secondary-footnote"><Link to="/register/admin">Admin registration</Link><span> · </span><Link to="/">Back to welcome</Link></p>
    </AuthLayout>
  );
}
