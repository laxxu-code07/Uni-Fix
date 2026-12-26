import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/layout/AuthLayout.jsx";

const sampleGuidelines = [
  "Use Uni-Fix to report campus maintenance issues and follow the progress of your requests.",
  "Provide accurate details and respectful descriptions when submitting a request.",
  "Keep your sign-in details private and use only the account assigned to you.",
  "Campus staff may review requests and update their status. For urgent safety concerns, contact campus staff directly.",
];

export default function Terms() {
  const navigate = useNavigate();

  function goBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate("/register/admin");
  }

  return (
    <AuthLayout className="terms-content">
      <section className="terms-card">
        <div>
          <p className="eyebrow">SAMPLE TERMS · PROTOTYPE ONLY</p>
          <h2>Terms and Conditions</h2>
          <p className="terms-disclaimer">
            These sample guidelines are for the Uni-Fix prototype demonstration only. They are not an approved college policy.
          </p>
          <ul className="terms-list">
            {sampleGuidelines.map((guideline) => (
              <li key={guideline}>{guideline}</li>
            ))}
          </ul>
        </div>
        <button className="primary-button" type="button" onClick={goBack}>
          <span className="back-arrow" aria-hidden="true">←</span>
          <span>Back</span>
        </button>
      </section>
    </AuthLayout>
  );
}
