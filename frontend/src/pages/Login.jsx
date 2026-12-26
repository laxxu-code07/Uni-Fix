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
  const [role, setRole] = useState(() =>
    new URLSearchParams(window.location.search).get("role") === "admin" ? "admin" : "student",
  );
  const [message, setMessage] = useState(location.state?.notice ?? "");
  const [messageType, setMessageType] = useState(location.state?.notice ? "success" : "error");
  const [submitting, setSubmitting] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setMessageType("error");
    setSubmitting(true);
    const values = new FormData(event.currentTarget);

    try {
      const result = await loginAccount({
        email: values.get("email"),
        password: values.get("password"),
      });
      const isExpectedRole = role === "admin"
        ? result.user.role === "admin"
        : ["student", "staff"].includes(result.user.role);

      if (!isExpectedRole) {
        await logoutAccount().catch(() => {});
        throw new Error(`This account is registered as ${result.user.role}. Choose the matching workspace.`);
      }

      setUser(result.user);
      navigate("/dashboard", { replace: true });
    } catch (error) {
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
