import { Link } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout.jsx";

export default function NotFound() {
  return (
    <AuthLayout className="terms-content">
      <section className="terms-card">
        <div>
          <p className="eyebrow">PAGE NOT FOUND</p>
          <h2>This page isn’t available.</h2>
          <p>Return to the UniFix welcome page to continue.</p>
        </div>
        <Link className="primary-button" to="/">Back to welcome</Link>
      </section>
    </AuthLayout>
  );
}