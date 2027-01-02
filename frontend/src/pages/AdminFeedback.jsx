import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRequestFeedback } from "../api/requestsApi.js";

function formatTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

export default function AdminFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getRequestFeedback()
      .then((result) => { if (active) setFeedback(result.feedback ?? []); })
      .catch((loadError) => { if (active) setError(loadError.message || "Could not load feedback."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-800 sm:px-8 lg:px-12">
      <section className="mx-auto max-w-5xl">
        <Link to="/dashboard" className="text-sm text-blue-700 hover:underline">← Back to dashboard</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-blue-700">Admin workspace</p>
        <h1 className="mt-2 text-3xl font-bold">Request feedback</h1>
        <p className="mt-2 text-slate-600">Feedback received for resolved maintenance requests.</p>
        {error && <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {loading ? <p className="mt-8 text-slate-600" role="status">Loading feedback…</p> : feedback.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">No feedback has been submitted yet.</div>
        ) : (
          <div className="mt-7 grid gap-4">
            {feedback.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-blue-700">REQ-{String(item.request_id).padStart(4, "0")}</p>
                    <h2 className="mt-1 text-base font-semibold">{item.request_title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{item.submitted_by} · {item.request_location}</p>
                  </div>
                  <time className="text-xs text-slate-500">{formatTimestamp(item.created_at)}</time>
                </div>
                <p className="mt-4 font-semibold text-amber-700" aria-label={`${item.rating} out of 5 stars`}>{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)} <span className="text-sm">{item.rating}/5</span></p>
                {item.comment && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{item.comment}</p>}
                <Link to={`/requests#request-${item.request_id}`} className="mt-3 inline-block text-xs font-semibold text-blue-700 hover:underline">View request</Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
