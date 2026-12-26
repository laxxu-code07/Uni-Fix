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
      <header className="dashboard-topbar flex-wrap gap-3">
        <Link className="brand-lockup" to="/" aria-label="UniFix home">
          <span className="brand-mark"><img src="/icons/wrench.svg" alt="" /></span>
          <span className="brand-name">UniFix</span>
        </Link>
        <div className="flex min-w-0 flex-wrap items-center justify-start gap-2 sm:justify-end">
          {user.profile_picture_url && <img className="h-10 w-10 rounded-full object-cover" src={user.profile_picture_url} alt={`${user.name} profile`} />}
          <Link to="/profile" className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 no-underline hover:bg-blue-50">My profile</Link>
          {user.role === "admin" && <Link to="/admin/users" className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 no-underline hover:bg-blue-50">Manage users</Link>}
          <Link to="/requests" className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 no-underline hover:bg-blue-50">Maintenance requests</Link>
          <button className="secondary-button" type="button" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="dashboard-main">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>Welcome, {user.name}</h1>
        <p className="dashboard-intro">Here are the account details linked to your Uni-Fix profile.</p>
        {user.role !== "admin" && !user.profile_picture_url && (
          <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Add your required profile picture from My profile.</p>
        )}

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
