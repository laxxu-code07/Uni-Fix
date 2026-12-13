import { Link } from "react-router-dom";

const benefits = [
  "One place for every maintenance request",
  "Clear updates from submission to resolution",
  "Safer, more comfortable learning spaces",
];

export default function BrandPanel() {
  return (
    <aside className="brand-panel">
      <Link className="brand-lockup" to="/" aria-label="UniFix home">
        <span className="brand-mark">
          <img src="/icons/wrench.svg" alt="" />
        </span>
        <span className="brand-name">UniFix</span>
      </Link>

      <div className="brand-introduction">
        <p className="eyebrow brand-eyebrow">A BETTER CAMPUS, TOGETHER</p>
        <h1>Small fixes.<br />Better campus days.</h1>
        <p className="brand-description">
          Report a problem, follow its progress, and help keep shared spaces ready for everyone.
        </p>
      </div>

      <img
        className="campus-illustration"
        src="/images/campus-maintenance.png"
        alt="Illustration of a campus and its maintenance team"
      />

      <ul className="brand-benefits" aria-label="UniFix benefits">
        {benefits.map((benefit) => (
          <li key={benefit}>
            <img src="/icons/circle-check.svg" alt="" />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>

      <p className="brand-footer">UniFix · Campus services made simple</p>
    </aside>
  );
}