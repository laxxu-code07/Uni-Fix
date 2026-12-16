import { Link } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout.jsx";

export default function Landing() {
  return (
    <AuthLayout className="welcome-content" wide>
      <header className="page-heading">
        <p className="eyebrow">WELCOME TO UNIFIX</p>
        <h2>A campus that works for you.</h2>
        <p>From a flickering light to a faulty projector, get the right help without the runaround.</p>
      </header>

      <Link className="primary-button welcome-login" to="/login">
        <img src="/icons/arrow-right.svg" alt="" />
        <span>Login to your workspace</span>
      </Link>

      <div className="welcome-registration">
        <p className="welcome-prompt">New here? Choose how you’d like to get started.</p>
        <div className="registration-cards">
          <article className="registration-card student-card">
            <h3>Student / Staff</h3>
            <img className="card-icon" src="/icons/graduation-cap.svg" alt="" />
            <p>Register with the one-time Unique ID provided by your admin.</p>
            <Link className="secondary-button" to="/register">Register account</Link>
          </article>
          <article className="registration-card admin-card">
            <h3>Admin</h3>
            <img className="card-icon" src="/icons/shield-check.svg" alt="" />
            <p>Create an admin account with the registration key provided for this demo.</p>
            <Link className="secondary-button" to="/register/admin">Admin registration</Link>
          </article>
        </div>
        <p className="contact-hint">Need your Unique ID? For this prototype, any unused value is accepted.</p>
      </div>
    </AuthLayout>
  );
}
