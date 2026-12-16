import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function formatCreatedAt(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    try {
      await signOut();
    } catch {
      // Clear the local session and return to Login even if the API is unavailable.
    }
    navigate("/login", { replace: true });
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-topbar">
        <Link className="brand-lockup" to="/" aria-label="UniFix home">
          <span className="brand-mark"><img src="/icons/wrench.svg" alt="" /></span>
          <span className="brand-name">UniFix</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link to="/requests" className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 no-underline hover:bg-blue-50">Maintenance requests</Link>
          <button className="secondary-button" type="button" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="dashboard-main">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>Welcome, {user.name}</h1>
        <p className="dashboard-intro">Here are the account details linked to your Uni-Fix profile.</p>

        <section className="dashboard-card" aria-labelledby="account-details-heading">
          <h2 id="account-details-heading">Account details</h2>
          <dl className="dashboard-details">
            <div><dt>Name</dt><dd>{user.name}</dd></div>
            <div><dt>Role</dt><dd className="role-badge">{user.role}</dd></div>
            <div><dt>Created at</dt><dd>{formatCreatedAt(user.created_at)}</dd></div>
          </dl>
        </section>
      </main>
    </div>
  );
}
