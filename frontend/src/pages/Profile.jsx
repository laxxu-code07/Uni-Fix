import { useState } from "react";
import { Link } from "react-router-dom";
import { updateProfile } from "../api/profileApi.js";
import { useAuth } from "../context/AuthContext.jsx";
import ProfilePictureField from "../components/ui/ProfilePictureField.jsx";

export default function Profile() {
  const { user, setUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    const form = new FormData(event.currentTarget);
    const details = new FormData();
    for (const key of ["name", "phone", "department", "profilePicture"]) {
      const value = form.get(key);
      if (value !== null && value !== "") details.append(key, value);
    }
    try {
      const result = await updateProfile(details);
      setUser(result.user);
      setMessage("Your profile has been updated.");
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-10 text-slate-800 sm:px-8">
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <Link to="/dashboard" className="text-sm text-blue-700 hover:underline">← Back to dashboard</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-blue-700">Account settings</p>
        <h1 className="mt-2 text-3xl font-bold">My profile</h1>
        <p className="mt-2 text-slate-600">Update your contact details and profile picture.</p>
        <form className="mt-7 grid gap-5" onSubmit={handleSubmit}>
          <ProfilePictureField
            id="profile-picture"
            label={`Profile picture ${user.role === "admin" ? "(optional)" : "(required)"}`}
            required={user.role !== "admin" && !user.profile_picture_url}
            currentPicture={user.profile_picture_url ?? ""}
          />
          <label className="grid gap-2 text-sm font-semibold">Full name<input name="name" defaultValue={user.name} minLength={2} maxLength={100} required className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
          <label className="grid gap-2 text-sm font-semibold">Phone<input name="phone" defaultValue={user.phone ?? ""} type="tel" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
          <label className="grid gap-2 text-sm font-semibold">Department<input name="department" defaultValue={user.department ?? ""} maxLength={100} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal" /></label>
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          {message && <p className="text-sm text-green-700" role="status">{message}</p>}
          <button disabled={saving} className="rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{saving ? "Saving…" : "Save profile"}</button>
        </form>
      </section>
    </main>
  );
}
