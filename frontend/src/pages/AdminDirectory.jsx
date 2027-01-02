import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminRequestDirectory } from "../api/requestsApi.js";

const directoryLabels = {
  category: { title: "Request categories", noun: "category" },
  location: { title: "Request locations", noun: "location" },
};

export default function AdminDirectory({ dimension }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const labels = directoryLabels[dimension];

  useEffect(() => {
    let active = true;
    getAdminRequestDirectory(dimension)
      .then((result) => { if (active) setItems(result.items ?? []); })
      .catch((loadError) => { if (active) setError(loadError.message || `Could not load ${dimension} data.`); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dimension]);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-800 sm:px-8 lg:px-12">
      <section className="mx-auto max-w-7xl">
        <Link to="/dashboard" className="text-sm text-blue-700 hover:underline">← Back to dashboard</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-blue-700">Admin workspace</p>
        <h1 className="mt-2 text-3xl font-bold">{labels.title}</h1>
        <p className="mt-2 text-slate-600">Browse values reported on maintenance requests and open matching requests.</p>
        {error && <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {loading ? <p className="mt-8 text-slate-600" role="status">Loading {labels.noun} breakdown…</p> : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">No request {labels.noun} values have been recorded.</div>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const filter = new URLSearchParams({ [dimension]: item.name });
              return (
                <article key={item.name} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="break-words text-base font-semibold">{item.name}</h2>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{item.request_count} requests</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-xs text-slate-500">Pending review</dt><dd className="mt-1 font-semibold">{item.pending_review}</dd></div>
                    <div><dt className="text-xs text-slate-500">In progress</dt><dd className="mt-1 font-semibold">{item.in_progress}</dd></div>
                    <div><dt className="text-xs text-slate-500">Resolved</dt><dd className="mt-1 font-semibold">{item.resolved}</dd></div>
                    <div><dt className="text-xs text-slate-500">High / critical</dt><dd className="mt-1 font-semibold">{item.high_priority} / {item.critical}</dd></div>
                  </dl>
                  <Link to={`/requests?${filter.toString()}`} className="mt-4 inline-flex rounded-md border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 no-underline hover:bg-blue-50">View matching requests</Link>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
