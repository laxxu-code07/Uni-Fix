import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRequestHistory } from "../api/requestsApi.js";
import { useAuth } from "../context/AuthContext.jsx";

const statusLabels = {
  pending: "Pending review",
  in_progress: "In progress",
  resolved: "Resolved",
};

function formatTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

function describeEvent(event) {
  if (event.event_type === "created") return `Request submitted as ${statusLabels[event.to_status] ?? event.to_status}.`;
  if (event.event_type === "snapshot") return `Status recorded as ${statusLabels[event.to_status] ?? event.to_status}.`;
  return `Status changed from ${statusLabels[event.from_status] ?? event.from_status} to ${statusLabels[event.to_status] ?? event.to_status}.`;
}

export default function RequestHistory() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getRequestHistory()
      .then((result) => { if (active) setHistory(result.history ?? []); })
      .catch((loadError) => { if (active) setError(loadError.message || "Could not load request history."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-800 sm:px-8 lg:px-12">
      <section className="mx-auto max-w-5xl">
        <Link to="/dashboard" className="text-sm text-blue-700 hover:underline">← Back to dashboard</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-blue-700">{user.role === "admin" ? "Admin workspace" : "My workspace"}</p>
        <h1 className="mt-2 text-3xl font-bold">Request history</h1>
        <p className="mt-2 text-slate-600">{user.role === "admin" ? "Status events across all campus maintenance requests." : "Status events for your maintenance requests."}</p>

        {error && <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {loading ? <p className="mt-8 text-slate-600" role="status">Loading request history…</p> : history.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">No request history is available yet.</div>
        ) : (
          <ol className="mt-7 space-y-4">
            {history.map((event) => (
              <li key={event.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">REQ-{String(event.request_id).padStart(4, "0")}</p>
                    <h2 className="mt-1 text-base font-semibold">{event.title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{describeEvent(event)}</p>
                    <p className="mt-1 text-xs text-slate-500">{event.location}{event.changed_by_name ? ` · Updated by ${event.changed_by_name}` : ""}</p>
                  </div>
                  <time className="shrink-0 text-xs text-slate-500">{formatTimestamp(event.changed_at)}</time>
                </div>
                <Link to={`/requests#request-${event.request_id}`} className="mt-3 inline-block text-xs font-semibold text-blue-700 hover:underline">View request</Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}
