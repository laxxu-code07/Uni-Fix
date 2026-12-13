import BrandPanel from "./BrandPanel.jsx";

export default function AuthLayout({ children, className = "", wide = false }) {
  return (
    <div className="auth-shell grid min-h-screen grid-cols-1 min-[901px]:grid-cols-[minmax(360px,40.25%)_minmax(0,1fr)]">
      <BrandPanel />
      <main className="auth-stage">
        <div className={`auth-content${wide ? " auth-content-wide" : ""} ${className}`.trim()}>
          {children}
        </div>
      </main>
    </div>
  );
}
