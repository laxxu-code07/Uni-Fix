import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { getAdminDashboard, getRequests } from "../api/requestsApi.js";
import { generateRegistrationId } from "../api/usersApi.js";
import { useAuth } from "../context/AuthContext.jsx";

const statusInfo = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-800 ring-amber-200" },
  in_progress: { label: "In progress", className: "bg-blue-50 text-blue-800 ring-blue-200" },
  resolved: { label: "Resolved", className: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
};

function getInitials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
}

function formatDateTime(value) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

function requestReference(id) {
  return `REQ-${String(id).padStart(4, "0")}`;
}

function displayStatus(status = "unknown") {
  const normalized = String(status || "unknown");
  return statusInfo[normalized]?.label ?? normalized.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}

function StudentDashboard({ user, onLogout }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 4;

  async function loadRequests() {
    setLoading(true);
    setError("");
    try {
      const result = await getRequests();
      if (!Array.isArray(result)) throw new Error("The request service returned an unexpected response.");
      setRequests(result);
      setPage(1);
    } catch (loadError) {
      setError(loadError.message || "Could not load your maintenance requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  const counts = requests.reduce((total, request) => {
    total.all += 1;
    if (Object.hasOwn(total, request.status)) total[request.status] += 1;
    return total;
  }, { all: 0, pending: 0, in_progress: 0, resolved: 0 });
  const orderedRequests = [...requests].sort((a, b) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const pageCount = Math.max(1, Math.ceil(orderedRequests.length / pageSize));
  const visibleRequests = orderedRequests.slice((page - 1) * pageSize, page * pageSize);
  const latestRequest = [...requests].sort((a, b) =>
    new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime(),
  )[0];
  const latestResolved = [...requests]
    .filter((request) => request.status === "resolved")
    .sort((a, b) => new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime())[0];
  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? "Good morning" : greetingHour < 18 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kathmandu",
  }).format(new Date());

  const statusTone = {
    pending: "bg-blue-50 text-blue-700",
    in_progress: "bg-blue-100 text-blue-800",
    resolved: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="min-h-screen bg-[#4385C5] text-[#1E2F4D] md:grid md:grid-cols-[9.5rem_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col overflow-x-hidden bg-[#596477] px-3 py-5 text-white md:min-h-screen md:px-5">
        <Link to="/" className="flex items-center gap-2 no-underline" aria-label="UniFix home">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#2F68DF]"><img src="/icons/wrench.svg" alt="" className="h-4 w-4" /></span>
          <span className="text-base font-bold" style={{ color: "#fff" }}>UniFix</span>
        </Link>
        <p className="mt-1 text-[8px] font-medium uppercase tracking-wide text-slate-200">Campus maintenance</p>
        <p className="mt-5 hidden text-[8px] uppercase tracking-wide text-slate-200 md:block">Normal user · {user.role}</p>
        <nav className="mt-3 flex gap-2 overflow-x-auto md:flex-col" aria-label="Main navigation">
          <Link to="/dashboard" aria-current="page" style={{ color: "#2F68DF" }} className="shrink-0 rounded-lg bg-[#EEF3FF] px-2.5 py-2 text-[10px] font-semibold no-underline">▦ &nbsp;Dashboard</Link>
          <Link to="/requests" style={{ color: "#fff" }} className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] no-underline hover:bg-white/10">My Requests</Link>
          <Link to="/history" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">History</Link>
          <Link to="/profile" style={{ color: "#fff" }} className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] no-underline hover:bg-white/10">Profile</Link>
        </nav>
        <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 md:mt-auto">
          <div className="flex min-w-0 items-center gap-2">
            {user.profile_picture_url ? (
              <img className="h-9 w-9 rounded-full object-cover" src={user.profile_picture_url} alt={`${user.name} profile`} />
            ) : (
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#EEF3FF] text-[10px] font-bold text-[#2F68DF]">{getInitials(user.name)}</span>
            )}
            <span className="min-w-0"><span className="block truncate text-xs font-semibold">{user.name}</span><span className="text-[10px] capitalize text-slate-200">{user.role}</span></span>
          </div>
          <button type="button" onClick={onLogout} className="rounded p-2 text-white hover:bg-white/10" aria-label="Log out" title="Log out">↪</button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-12 flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 sm:px-8">
          <p className="text-[10px] font-medium text-slate-700">My workspace <span className="px-1 text-slate-400">/</span> Dashboard</p>
          <div className="flex items-center gap-4 text-[10px] text-slate-700">
            <time>{today}</time>
            <span className="text-slate-500" role="img" aria-label="Notifications are not available yet" title="Notifications are not available yet">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7"><path strokeLinecap="round" strokeLinejoin="round" d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-5 py-6 sm:px-5 sm:py-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-lg font-bold leading-6 text-[#1E2F4D] sm:text-xl">{greeting}, {user.name} 👋</h1>
              <p className="mt-1 text-[10px] text-[#1E2F4D]">Let's keep your campus running smoothly. Here's what's happening with your requests.</p>
            </div>
            <Link to="/requests?new=1" style={{ color: "#fff" }} className="inline-flex min-h-8 shrink-0 items-center justify-center gap-2 rounded-md bg-[#2F68DF] px-3 py-2 text-[10px] font-semibold no-underline hover:bg-blue-800">＋ Submit Request</Link>
          </div>

          {error && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert"><span>{error}</span><button type="button" onClick={loadRequests} className="rounded-md border border-red-300 px-3 py-1.5 font-semibold">Try again</button></div>}

          <section className="mt-4 grid gap-2 sm:grid-cols-2 md:grid-cols-4" aria-label="Request summary">
            {[
              ["Total Requests", counts.all, "All your maintenance requests", "▤"],
              ["Open", counts.pending, "Submitted or under review", "◷"],
              ["In Progress", counts.in_progress, "Currently being handled", "⚒"],
              ["Resolved", counts.resolved, "Completed requests", "✓"],
            ].map(([label, count, hint, icon]) => (
              <article key={label} className="min-h-24 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between"><p className="text-[10px] text-slate-500">{label}</p><span className="text-sm text-[#2F68DF]" aria-hidden="true">{icon}</span></div>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#1E2F4D]" aria-live="polite">{loading || error ? "—" : count}</p>
                <p className="mt-1 text-[8px] text-slate-500">{hint}</p>
              </article>
            ))}
          </section>

          <div className="mt-3 grid items-start gap-3 md:grid-cols-[minmax(0,2.55fr)_minmax(180px,1fr)]">
            <section className="min-h-0 min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-sm md:min-h-[310px] sm:p-4" aria-labelledby="recent-requests-heading">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 id="recent-requests-heading" className="text-xs font-bold">Recent Requests</h2><p className="mt-2 text-[10px] text-slate-500">Your latest updates at a glance</p></div>
                <Link to="/requests" style={{ color: "#2F68DF" }} className="text-[10px] font-semibold no-underline hover:underline">View all requests</Link>
              </div>
              {loading ? <p className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600" role="status">Loading your requests…</p> : error ? <p className="mt-5 text-sm text-slate-600">Requests could not be loaded. Use Try again above.</p> : (
                <>
                  <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full min-w-[430px] border-collapse text-left text-[10px]">
                      <thead className="bg-slate-50 text-slate-500"><tr><th className="px-2 py-2.5 font-medium">Request ID</th><th className="px-2 py-2.5 font-medium">Problem</th><th className="px-2 py-2.5 font-medium">Location</th><th className="px-2 py-2.5 font-medium">Status</th><th className="px-2 py-2.5 font-medium">Action</th></tr></thead>
                      <tbody className="divide-y divide-slate-100">
                        {requests.length === 0 ? <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-500">No requests yet. Submit a campus repair request to see it here.</td></tr> : visibleRequests.map((request) => (
                          <tr key={request.id} className="text-slate-700">
                            <td className="whitespace-nowrap px-2 py-2.5 font-semibold text-[#2F68DF]">{requestReference(request.id)}</td>
                            <td className="max-w-52 px-2 py-2.5"><span className="block truncate" title={request.title}>{request.title}</span></td>
                            <td className="max-w-40 px-2 py-2.5"><span className="block truncate" title={request.location}>{request.location}</span></td>
                            <td className="px-2 py-2.5"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-semibold ${statusTone[request.status] ?? "bg-slate-100 text-slate-700"}`}>{displayStatus(request.status)}</span></td>
                            <td className="px-2 py-2.5"><Link to={`/requests#request-${request.id}`} style={{ color: "#2F68DF" }} className="font-semibold no-underline hover:underline">View</Link></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span>{requests.length === 0 ? "0 requests" : `${visibleRequests.length} recent requests`} · <Link to="/requests" style={{ color: "#2F68DF" }} className="no-underline">View all {requests.length}</Link></span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded px-2 py-1 text-[#2F68DF] disabled:text-slate-300" aria-label="Previous page">‹</button>
                      <span>{page} / {pageCount}</span>
                      <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount} className="rounded px-2 py-1 text-[#2F68DF] disabled:text-slate-300" aria-label="Next page">›</button>
                    </div>
                  </div>
                </>
              )}
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm md:min-h-[225px] sm:p-4" aria-labelledby="latest-update-heading">
              <h2 id="latest-update-heading" className="text-xs font-bold">Latest update</h2>
              {loading ? <p className="mt-4 text-xs text-slate-500" role="status">Loading latest update…</p> : error ? <p className="mt-4 text-xs text-slate-500">Latest update unavailable.</p> : latestRequest ? (
                <>
                  <span className={`mt-3 inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${statusTone[latestRequest.status] ?? "bg-slate-100 text-slate-700"}`}>{displayStatus(latestRequest.status)}</span>
                  <h3 className="mt-3 text-sm font-bold leading-5">{latestRequest.title}</h3>
                  <p className="mt-2 text-[10px] leading-4 text-slate-500">{requestReference(latestRequest.id)} · {latestRequest.location}</p>
                  <p className="mt-2 text-[10px] leading-4 text-slate-500">Latest saved status: {displayStatus(latestRequest.status)}.</p>
                  <p className="mt-3 text-[10px] text-slate-500">Last updated {formatDateTime(latestRequest.updated_at || latestRequest.created_at)}</p>
                  <Link to={`/requests#request-${latestRequest.id}`} style={{ color: "#1E2F4D" }} className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold no-underline hover:bg-slate-50">→ Track request</Link>
                </>
              ) : <p className="mt-4 text-xs leading-5 text-slate-500">No request updates yet. Your latest saved update will appear here.</p>}
            </section>
          </div>

          <div className="mt-3 grid items-start gap-3 md:grid-cols-[minmax(0,2.55fr)_minmax(180px,1fr)]">
            <section className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:p-4" aria-labelledby="feedback-heading">
              <div><h2 id="feedback-heading" className="text-xs font-bold">Request feedback</h2>{latestResolved ? <><p className="mt-2 text-xs font-semibold">{latestResolved.title} · {requestReference(latestResolved.id)}</p><p className="mt-1 text-[10px] text-slate-500">{latestResolved.feedback ? "Thank you — your feedback has been submitted." : "Your resolved request is ready for feedback."}</p></> : <p className="mt-2 text-[10px] text-slate-500">Feedback becomes available after one of your requests is resolved.</p>}</div>
              {latestResolved && !latestResolved.feedback && <Link to={`/requests#request-${latestResolved.id}`} className="shrink-0 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 no-underline hover:bg-blue-50">Give feedback</Link>}
            </section>
            <section className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-4" aria-labelledby="need-fixed-heading">
              <h2 id="need-fixed-heading" className="text-xs font-bold">Need something fixed?</h2>
              <p className="mt-3 text-[10px] leading-4 text-slate-500">Add a clear description and location so your campus team can review the issue.</p>
              <Link to="/requests?new=1" style={{ color: "#2F68DF" }} className="mt-3 inline-block text-[10px] font-semibold no-underline hover:underline">Submit a maintenance request →</Link>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

const adminStatusLabels = {
  pending: "Pending review",
  in_progress: "In progress",
  resolved: "Resolved",
};

function formatMonth(value) {
  const date = new Date(`${value}-01T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-US", { month: "short" }).format(date);
}

function AdminDashboard({ user, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatingId, setGeneratingId] = useState(false);
  const [generatedId, setGeneratedId] = useState("");
  const [generatedIdExpiresAt, setGeneratedIdExpiresAt] = useState("");
  const [copyNotice, setCopyNotice] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const result = await getAdminDashboard();
      setDashboard(result);
    } catch (loadError) {
      setError(loadError.message || "Could not load admin dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadDashboard(); }, []);

  async function handleGenerateId() {
    setGeneratingId(true);
    setError("");
    setCopyNotice("");
    try {
      const result = await generateRegistrationId();
      setGeneratedId(result.unique_id);
      setGeneratedIdExpiresAt(result.expires_at);
    } catch (generateError) {
      setError(generateError.message || "Could not generate a registration ID.");
    } finally {
      setGeneratingId(false);
    }
  }

  async function copyGeneratedId() {
    try {
      await navigator.clipboard.writeText(generatedId);
      setCopyNotice("ID copied. It can be used once for Student/Staff registration.");
    } catch {
      setCopyNotice("Copy is unavailable here. Select and copy the ID above.");
    }
  }

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kathmandu",
  }).format(new Date());
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const stats = dashboard?.stats ?? {};
  const statusCounts = dashboard?.statusCounts ?? {};
  const monthlyRequests = dashboard?.monthlyRequests ?? [];
  const recentRequests = dashboard?.recentRequests ?? [];
  const maxStatusCount = Math.max(1, ...Object.values(statusCounts));
  const maxMonthlyCount = Math.max(1, ...monthlyRequests.map((item) => item.count));
  const cards = [
    ["Total Requests", stats.totalRequests, "All user requests", "▤", "text-[#3168DD]"],
    ["Pending Review", stats.pendingReview, "Awaiting admin review", "◷", "text-amber-600"],
    ["High Priority", stats.highPriority, "Needs timely attention", "⚑", "text-orange-600"],
    ["Critical", stats.critical, "Requires urgent attention", "!", "text-red-600"],
    ["In Progress", stats.inProgress, "Currently being handled", "⚒", "text-[#4283C5]"],
    ["Resolved", stats.resolved, "Completed requests", "✓", "text-emerald-600"],
  ];

  return (
    <div className="min-h-screen bg-[#4385C5] text-[#192A42] md:grid md:grid-cols-[9.5rem_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col overflow-x-hidden bg-[#596477] px-3 py-5 text-white md:min-h-screen md:px-5">
        <Link to="/" className="flex items-center gap-2 no-underline" aria-label="UniFix home">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[#3168DD]"><img src="/icons/wrench.svg" alt="" className="h-4 w-4" /></span>
          <span className="text-base font-bold text-white">UniFix</span>
        </Link>
        <p className="mt-1 text-[8px] font-medium uppercase tracking-wide text-slate-200">Campus maintenance</p>
        <p className="mt-5 hidden text-[8px] uppercase tracking-wide text-slate-200 md:block">Admin workspace</p>
        <nav className="mt-3 flex gap-2 overflow-x-auto md:flex-col" aria-label="Admin navigation">
          <Link to="/dashboard" aria-current="page" className="shrink-0 rounded-lg bg-[#EEF3FF] px-2.5 py-2 text-[10px] font-semibold text-[#3168DD] no-underline">▦ &nbsp;Dashboard</Link>
          <button type="button" onClick={handleGenerateId} disabled={generatingId} className="shrink-0 rounded-lg px-2.5 py-2 text-left text-[10px] text-white hover:bg-white/10 disabled:opacity-60">＋ &nbsp;Generate ID</button>
          <Link to="/admin/users" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">Users</Link>
          <Link to="/admin/feedback" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">Feedback</Link>
          <Link to="/requests" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">All Requests</Link>
          <Link to="/admin/categories" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">Categories</Link>
          <Link to="/admin/locations" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">Locations</Link>
          <Link to="/history" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">History</Link>
          <a href="#analytics" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">Analytics</a>
          <Link to="/profile" className="shrink-0 rounded-lg px-2.5 py-2 text-[10px] text-white no-underline hover:bg-white/10">Profile</Link>
        </nav>
        <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 md:mt-auto">
          <div className="flex min-w-0 items-center gap-2">
            {user.profile_picture_url ? <img className="h-7 w-7 rounded-full object-cover" src={user.profile_picture_url} alt={`${user.name} profile`} /> : <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#EEF3FF] text-[10px] font-bold text-[#3168DD]">{getInitials(user.name)}</span>}
            <span className="min-w-0"><span className="block truncate text-[10px] font-semibold">{user.name}</span><span className="text-[9px] capitalize text-slate-200">Admin</span></span>
          </div>
          <button type="button" onClick={onLogout} className="rounded p-2 text-white hover:bg-white/10" aria-label="Log out" title="Log out">↪</button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-11 flex-wrap items-center justify-between gap-3 bg-white px-5 py-3 sm:px-8">
          <p className="text-[10px] font-medium text-slate-700">Admin workspace <span className="px-1 text-slate-400">/</span> Dashboard</p>
          <div className="flex items-center gap-3 text-[10px] text-slate-700">
            <time>{today}</time>
            <span role="img" aria-label="Notifications are not available yet" title="Notifications are not available yet">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7"><path strokeLinecap="round" strokeLinejoin="round" d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] px-5 py-6 sm:px-6 sm:py-7 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-lg font-bold leading-6 text-[#192A42] sm:text-xl">{greeting}, {user.name}</h1>
              <p className="mt-1 text-[10px] text-[#192A42]">A clear view of campus maintenance. Prioritize, assign and keep things moving.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleGenerateId} disabled={generatingId} className="inline-flex min-h-8 items-center justify-center gap-2 rounded-md bg-white px-3 py-2 text-[10px] font-semibold text-[#3168DD] shadow-sm hover:bg-blue-50 disabled:opacity-60">＋ {generatingId ? "Generating…" : "Generate ID"}</button>
              <Link to="/requests" className="inline-flex min-h-8 items-center justify-center gap-2 rounded-md bg-[#3168DD] px-3 py-2 text-[10px] font-semibold text-white no-underline hover:bg-[#2457C9]">→ All Requests</Link>
            </div>
          </div>

          {error && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert"><span>{error}</span><button type="button" onClick={loadDashboard} className="rounded-md border border-red-300 px-3 py-1.5 font-semibold">Try again</button></div>}
          {generatedId && <section className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-white p-3 text-sm" aria-live="polite"><div><p className="font-semibold">New single-use registration ID</p><p className="mt-1 font-mono text-lg tracking-wider text-[#3168DD]">{generatedId}</p><p className="mt-1 text-xs text-slate-600">Share this ID with one Student or Staff member. It expires {generatedIdExpiresAt ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" }).format(new Date(generatedIdExpiresAt)) : "in 30 days"}, or after successful registration.</p></div><button type="button" onClick={copyGeneratedId} className="rounded-md border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50">Copy ID</button>{copyNotice && <span className="text-xs text-slate-600" role="status">{copyNotice}</span>}</section>}

          <section className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-6" aria-label="Request summary">
            {cards.map(([label, count, hint, icon, tone]) => (
              <article key={label} className="min-h-24 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between"><p className="text-[10px] text-slate-500">{label}</p><span className={`text-sm ${tone}`} aria-hidden="true">{icon}</span></div>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#192A42]" aria-live="polite">{loading ? "—" : count ?? 0}</p>
                <p className="mt-1 text-[8px] text-slate-500">{hint}</p>
              </article>
            ))}
          </section>

          <div id="analytics" className="mt-3 grid items-start gap-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(150px,0.8fr)]">
            <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="status-analytics-heading">
              <h2 id="status-analytics-heading" className="text-xs font-bold">Requests by status</h2>
              <p className="mt-2 text-[10px] text-slate-500">{loading ? "Loading status totals…" : `${stats.totalRequests ?? 0} requests across the full lifecycle`}</p>
              <div className="mt-4 space-y-3">
                {Object.entries(adminStatusLabels).map(([status, label]) => {
                  const count = statusCounts[status] ?? 0;
                  const width = `${count === 0 ? 0 : Math.max(4, (count / maxStatusCount) * 100)}%`;
                  return <div key={status} className="grid grid-cols-[5.3rem_minmax(0,1fr)_2rem] items-center gap-2 text-[9px]"><span className="text-slate-600">{label}</span><span className="h-2 overflow-hidden rounded-full bg-[#EDF2FC]"><span className="block h-full rounded-full bg-[#3168DD]" style={{ width }} /></span><span className="text-right font-semibold tabular-nums text-slate-700">{loading ? "—" : count}</span></div>;
                })}
              </div>
            </section>

            <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="monthly-analytics-heading">
              <h2 id="monthly-analytics-heading" className="text-xs font-bold">Monthly requests</h2>
              <p className="mt-2 text-[10px] text-slate-500">Requests created over the last six months</p>
              <div className="mt-4 flex h-32 items-end justify-around gap-2 border-b border-slate-100 px-1">
                {monthlyRequests.map((month, index) => <div key={month.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"><span className="text-[8px] tabular-nums text-slate-500">{loading ? "" : month.count}</span><span className={`w-full max-w-7 rounded-t ${index === monthlyRequests.length - 1 ? "bg-[#3168DD]" : "bg-[#AFC7F4]"}`} style={{ height: `${Math.max(4, (month.count / maxMonthlyCount) * 78)}%` }} title={`${month.count} requests`} /><span className="pb-1 text-[8px] text-slate-500">{formatMonth(month.month)}</span></div>)}
                {!loading && monthlyRequests.length === 0 && <p className="pb-10 text-xs text-slate-500">No monthly data available.</p>}
                {loading && <p className="pb-10 text-xs text-slate-500" role="status">Loading analytics…</p>}
              </div>
              <p className="mt-3 text-[9px] text-slate-500">Counts reflect database request creation dates.</p>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="next-steps-heading">
              <h2 id="next-steps-heading" className="text-xs font-bold">Your next steps</h2>
              <div className="mt-4 rounded-md bg-[#EEF4FF] p-3 text-[9px] leading-4 text-[#3168DD]">◉ &nbsp;{loading ? "Loading pending requests…" : `${stats.pendingReview ?? 0} requests are waiting for review.`}</div>
              <div className="mt-3 grid gap-2">
                <Link to="/requests" className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 no-underline hover:bg-slate-50">Review requests</Link>
                <Link to="/admin/users" className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 no-underline hover:bg-slate-50">Manage users</Link>
                <Link to="/admin/feedback" className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 no-underline hover:bg-slate-50">Review feedback</Link>
                <button type="button" onClick={handleGenerateId} disabled={generatingId} className="rounded-md border border-slate-200 px-3 py-2 text-left text-[10px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Generate registration ID</button>
                <a href="#recent-requests" className="rounded-md border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 no-underline hover:bg-slate-50">View recent requests</a>
              </div>
            </section>
          </div>

          <section id="recent-requests" className="mt-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm" aria-labelledby="admin-recent-requests-heading">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 id="admin-recent-requests-heading" className="text-xs font-bold">Recent Requests</h2><p className="mt-2 text-[10px] text-slate-500">Latest campus reports from all users</p></div>
              <Link to="/requests" className="text-[10px] font-semibold text-[#3168DD] no-underline hover:underline">View all requests</Link>
            </div>
            {loading ? <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600" role="status">Loading recent requests…</p> : error ? <p className="mt-4 text-sm text-slate-600">Requests could not be loaded. Use Try again above.</p> : (
              <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[650px] border-collapse text-left text-[10px]">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="px-3 py-2.5 font-medium">Request ID</th><th className="px-3 py-2.5 font-medium">User</th><th className="px-3 py-2.5 font-medium">Problem</th><th className="px-3 py-2.5 font-medium">Location</th><th className="px-3 py-2.5 font-medium">Priority</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium">Action</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentRequests.length === 0 ? <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">No maintenance requests have been submitted yet.</td></tr> : recentRequests.map((request) => <tr key={request.id} className="text-slate-700"><td className="whitespace-nowrap px-3 py-2.5 font-semibold text-[#3168DD]">{requestReference(request.id)}</td><td className="max-w-32 px-3 py-2.5"><span className="block truncate" title={request.submitter_name}>{request.submitter_name}</span></td><td className="max-w-48 px-3 py-2.5"><span className="block truncate" title={request.title}>{request.title}</span></td><td className="max-w-36 px-3 py-2.5"><span className="block truncate" title={request.location}>{request.location}</span></td><td className="px-3 py-2.5"><span className={`whitespace-nowrap rounded-full px-2 py-1 text-[9px] font-semibold ${request.priority === "critical" ? "bg-red-50 text-red-700" : request.priority === "high" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{request.priority ?? "normal"}</span></td><td className="px-3 py-2.5"><span className="whitespace-nowrap rounded-full bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">{adminStatusLabels[request.status] ?? request.status}</span></td><td className="px-3 py-2.5"><Link to={`/requests#request-${request.id}`} className="font-semibold text-[#3168DD] no-underline hover:underline">View</Link></td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
            {!loading && !error && <p className="mt-3 text-[9px] text-slate-500">Showing {recentRequests.length} latest requests · {stats.totalRequests ?? 0} total</p>}
          </section>
        </main>
      </div>
    </div>
  );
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

  if (user.role === "admin") return <AdminDashboard user={user} onLogout={handleLogout} />;
  if (user.role === "student" || user.role === "staff") {
    return <StudentDashboard user={user} onLogout={handleLogout} />;
  }
  return <Navigate to="/login" replace />;
}
