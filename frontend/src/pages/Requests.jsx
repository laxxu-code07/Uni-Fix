import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { createRequest, deleteRequest, getRequests, submitRequestFeedback, updateRequest } from "../api/requestsApi.js";
import { useAuth } from "../context/AuthContext.jsx";

const blankForm = {
  title: "",
  description: "",
  category: "",
  location: "",
  priority: "normal",
  status: "pending",
};

const statusLabels = {
  pending: "Pending",
  in_progress: "In progress",
  resolved: "Resolved",
};

const priorityLabels = {
  normal: "Normal priority",
  high: "High priority",
  critical: "Critical priority",
};

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kathmandu",
  }).format(date);
}

export default function Requests() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(searchParams.get("new") === "1");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [statusDrafts, setStatusDrafts] = useState({});
  const [feedbackSavingId, setFeedbackSavingId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState(searchParams.get("category") ?? "");
  const [locationFilter, setLocationFilter] = useState(searchParams.get("location") ?? "");
  const fileInputRef = useRef(null);

  const isStudent = user?.role === "student";
  const isStaff = user?.role === "staff";
  const isAdmin = user?.role === "admin";
  const categories = [...new Set(requests.map((request) => request.category))].sort((a, b) => a.localeCompare(b));
  const locations = [...new Set(requests.map((request) => request.location))].sort((a, b) => a.localeCompare(b));
  const visibleRequests = requests.filter((request) =>
    (!categoryFilter || request.category === categoryFilter)
    && (!locationFilter || request.location === locationFilter),
  );

  async function refreshRequests() {
    setLoading(true);
    try {
      const data = await getRequests();
      setRequests(data);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshRequests();
  }, []);

  useEffect(() => {
    const targetId = window.location.hash.slice(1);
    if (!targetId || !requests.length) return;
    document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [requests]);

  function openNewForm() {
    setEditing(null);
    setForm(blankForm);
    setNotice("");
    setError("");
    setFormOpen(true);
  }

  function openEditForm(request) {
    setEditing(request);
    setForm({
      title: request.title,
      description: request.description,
      category: request.category,
      location: request.location,
      priority: request.priority ?? "normal",
      status: request.status,
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    setNotice("");
    setError("");
    setFormOpen(true);
  }

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function saveRequest(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const details = {
        title: form.title,
        description: form.description,
        category: form.category,
        location: form.location,
      };
      const values = new FormData(event.currentTarget);
      const selectedImage = values.get("requestImage");
      const requestImage = selectedImage instanceof File && selectedImage.size > 0 ? selectedImage : null;
      if (editing && isAdmin) {
        details.status = form.status;
        details.priority = form.priority;
      }

      if (editing) {
        await updateRequest(editing.id, details, requestImage);
        setNotice("Request updated.");
      } else {
        await createRequest(details, requestImage);
        setNotice("Request submitted.");
      }
      setFormOpen(false);
      setEditing(null);
      setForm(blankForm);
      await refreshRequests();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(request) {
    setError("");
    setNotice("");
    try {
      await updateRequest(request.id, { status: statusDrafts[request.id] ?? request.status });
      setNotice("Request status updated.");
      await refreshRequests();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function removeRequest(request) {
    if (!window.confirm("Delete this maintenance request?")) return;
    setError("");
    setNotice("");
    try {
      await deleteRequest(request.id);
      setRequests((current) => current.filter((item) => item.id !== request.id));
      setNotice("Request deleted.");
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  async function saveFeedback(event, request) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setFeedbackSavingId(request.id);
    setError("");
    setNotice("");
    try {
      await submitRequestFeedback(request.id, {
        rating: Number(values.get("rating")),
        comment: String(values.get("comment") ?? "").trim(),
      });
      setNotice("Thank you. Your feedback has been submitted.");
      await refreshRequests();
    } catch (feedbackError) {
      setError(feedbackError.message);
    } finally {
      setFeedbackSavingId(null);
    }
  }

  async function handleLogout() {
    try {
      await signOut();
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-10">
        <Link className="text-xl font-bold text-blue-700 no-underline" to="/">UniFix</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm capitalize text-slate-500 sm:inline">{user?.role}</span>
          <button className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-12 xl:px-12">
        <Link to="/dashboard" className="text-sm text-blue-700 hover:underline">← Back to dashboard</Link>
        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">Uni-Fix</p>
            <h1 className="mt-2 text-3xl font-bold">Maintenance requests</h1>
            <p className="mt-2 text-slate-600">
              {isAdmin ? "Review requests from students and staff and keep their status up to date." : "Report a campus issue and follow your request progress."}
            </p>
          </div>
          <Link to="/history" className="text-sm font-semibold text-blue-700 no-underline hover:underline">View request history</Link>
          {(isStudent || isStaff) && !formOpen && (
            <button onClick={openNewForm} className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800">
              New request
            </button>
          )}
        </div>

        {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{notice}</p>}

        {requests.length > 0 && <div className="mt-6 grid gap-3 sm:grid-cols-2" aria-label="Filter requests">
          <label className="grid gap-1.5 text-sm font-medium">Filter by category
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal">
              <option value="">All categories</option>
              {categories.map((category) => <option key={category} value={category}>{category}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">Filter by location
            <select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal">
              <option value="">All locations</option>
              {locations.map((location) => <option key={location} value={location}>{location}</option>)}
            </select>
          </label>
        </div>}

        {formOpen && (
          <form onSubmit={saveRequest} className="mt-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 sm:p-7">
            <h2 className="sm:col-span-2 text-xl font-semibold">{editing ? "Update request" : "Report a maintenance issue"}</h2>
            <>
                <label className="grid gap-1.5 text-sm font-medium">Title
                  <input name="title" value={form.title} onChange={updateField} minLength={3} maxLength={120} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Example: Broken classroom light" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Category
                  <input name="category" value={form.category} onChange={updateField} minLength={2} maxLength={60} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Electrical, plumbing, cleaning…" />
                </label>
                <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">Details
                  <textarea name="description" value={form.description} onChange={updateField} minLength={10} maxLength={2000} required rows={4} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Describe the problem." />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Location
                  <input name="location" value={form.location} onChange={updateField} minLength={2} maxLength={160} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Building and room" />
                </label>
                {!isAdmin && <label className="grid gap-1.5 text-sm font-medium">Request image (optional)
                  <input ref={fileInputRef} name="requestImage" type="file" accept="image/jpeg,image/png,image/webp" className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal" />
                  <span className="text-xs font-normal text-slate-500">JPG, PNG, or WebP; up to 5 MB. Uploading a new image replaces the current one.</span>
                </label>}
            </>
            {isAdmin && editing && (
              <>
                <label className="grid gap-1.5 text-sm font-medium">Status
                  <select name="status" value={form.status} onChange={updateField} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal">
                    <option value="pending">Pending</option>
                    <option value="in_progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">Priority
                  <select name="priority" value={form.priority} onChange={updateField} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal">
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </label>
              </>
            )}
            <div className="flex gap-3 sm:col-span-2">
              <button disabled={saving} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? "Saving…" : editing ? "Save changes" : "Submit request"}
              </button>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm">Cancel</button>
            </div>
          </form>
        )}

        <section className="mt-8" aria-label="Request list">
          {loading ? <p className="text-slate-600">Loading requests…</p> : visibleRequests.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
              {requests.length === 0 ? "No requests yet." : "No requests match the selected category and location."}
            </div>
          ) : (
            <div className="grid gap-4">
              {visibleRequests.map((request) => {
                const canUserManage = (isStudent || isStaff) && request.status === "pending";
                return (
                  <article id={`request-${request.id}`} key={request.id} className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-semibold">{request.title}</h2>
                          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">{statusLabels[request.status] ?? request.status}</span>
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${request.priority === "critical" ? "bg-red-50 text-red-700" : request.priority === "high" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{priorityLabels[request.priority] ?? priorityLabels.normal}</span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">{request.description}</p>
                        {request.image_path && <img src={`/api/requests/${request.id}/image`} alt={`Photo attached to ${request.title}`} loading="lazy" className="mt-3 max-h-72 max-w-full rounded-lg border border-slate-200 object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} />}
                      </div>
                      <p className="shrink-0 text-xs text-slate-500">{formatDate(request.created_at)}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                      <span><strong>Category:</strong> {request.category}</span>
                      <span><strong>Location:</strong> {request.location}</span>
                      {isAdmin && <span><strong>Submitted by:</strong> {request.submitter_name ?? `user #${request.created_by}`}{request.submitter_email ? ` · ${request.submitter_email}` : ""}</span>}
                    </div>

                    {!isAdmin && request.status === "resolved" && (
                      <section className="mt-4 border-t border-slate-100 pt-4" aria-label={`Feedback for ${request.title}`}>
                        {request.feedback ? (
                          <div className="text-sm text-slate-600"><strong className="text-slate-800">Your feedback:</strong> {request.feedback.rating}/5{request.feedback.comment ? ` · ${request.feedback.comment}` : ""}</div>
                        ) : (
                          <form onSubmit={(event) => saveFeedback(event, request)} className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-end">
                            <label className="grid gap-1.5 text-sm font-medium">Rate this repair
                              <select name="rating" required defaultValue="" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal">
                                <option value="" disabled>Select 1–5</option>
                                <option value="5">5 — Excellent</option>
                                <option value="4">4 — Good</option>
                                <option value="3">3 — Okay</option>
                                <option value="2">2 — Poor</option>
                                <option value="1">1 — Very poor</option>
                              </select>
                            </label>
                            <label className="grid gap-1.5 text-sm font-medium">Comment (optional)
                              <input name="comment" maxLength={1000} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" placeholder="Share a brief comment" />
                            </label>
                            <button type="submit" disabled={feedbackSavingId === request.id} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{feedbackSavingId === request.id ? "Submitting…" : "Send feedback"}</button>
                          </form>
                        )}
                      </section>
                    )}

                    {isAdmin && (
                      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                        <label className="text-sm font-medium">Update status
                          <select value={statusDrafts[request.id] ?? request.status} onChange={(event) => setStatusDrafts((current) => ({ ...current, [request.id]: event.target.value }))} className="ml-2 rounded-lg border border-slate-300 px-2 py-2 text-sm font-normal">
                            <option value="pending">Pending</option>
                            <option value="in_progress">In progress</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </label>
                        <button onClick={() => changeStatus(request)} className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Save status</button>
                        {isAdmin && <button onClick={() => openEditForm(request)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Edit details</button>}
                      </div>
                    )}

                    {(canUserManage || isAdmin) && (
                      <div className="mt-4 flex gap-3 border-t border-slate-100 pt-4">
                        {canUserManage && <button onClick={() => openEditForm(request)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Edit</button>}
                        <button onClick={() => removeRequest(request)} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50">Delete</button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
