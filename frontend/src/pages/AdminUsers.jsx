import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { deleteUser, getUsers, updateUser } from "../api/usersApi.js";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      const result = await getUsers();
      setUsers(result.users);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, []);

  async function changeRole(user, role) {
    setError("");
    setNotice("");
    try {
      const result = await updateUser(user.id, { role });
      setUsers((current) => current.map((item) => item.id === user.id ? result.user : item));
      setNotice(`${user.name}'s role was updated.`);
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function remove(user) {
    if (!window.confirm(`Delete ${user.name}'s account? Their maintenance requests will also be deleted.`)) return;
    setError("");
    setNotice("");
    try {
      await deleteUser(user.id);
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setNotice("Account deleted.");
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-8 text-slate-800 sm:px-8 lg:px-12">
      <section className="mx-auto max-w-7xl">
        <Link to="/dashboard" className="text-sm text-blue-700 hover:underline">← Back to dashboard</Link>
        <p className="mt-7 text-xs font-semibold uppercase tracking-widest text-blue-700">Admin workspace</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">User accounts</h1>
          <Link to="/register/admin" className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white no-underline hover:bg-blue-800">Create admin account</Link>
        </div>
        <p className="mt-2 text-slate-600">View accounts, update roles, and remove accounts when needed.</p>
        {error && <p className="mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {notice && <p className="mt-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700" role="status">{notice}</p>}
        {loading ? <p className="mt-8 text-slate-600">Loading accounts…</p> : (
          <>
          <div className="mt-7 grid gap-3 lg:hidden">
            {users.map((user) => (
              <article key={user.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  {user.profile_picture_url ? <img src={user.profile_picture_url} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" /> : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-100 text-xs text-slate-500">—</span>}
                  <div className="min-w-0">
                    <strong className="block truncate">{user.name}</strong>
                    <span className="text-xs text-slate-500">ID {user.unique_id ?? user.id}</span>
                  </div>
                </div>
                <p className="mt-3 break-all text-sm text-slate-600">{user.email}</p>
                <p className="mt-2 text-sm text-slate-600"><strong>Department:</strong> {user.department || "—"}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <label className="grid gap-1 text-xs font-semibold text-slate-600">Role
                    <select value={user.role} onChange={(event) => changeRole(user, event.target.value)} className="rounded-md border border-slate-300 px-2 py-2 text-sm capitalize"><option value="student">Student</option><option value="staff">Staff</option><option value="admin">Admin</option></select>
                  </label>
                  <button onClick={() => remove(user)} className="rounded-md border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50">Delete</button>
                </div>
              </article>
            ))}
            {!users.length && <p className="rounded-xl border border-slate-200 bg-white p-6 text-slate-500">No accounts found.</p>}
          </div>
          <div className="mt-7 hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
                <tr><th className="px-4 py-3">Account</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-4 py-3"><span className="flex items-center gap-3">{user.profile_picture_url ? <img src={user.profile_picture_url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-xs text-slate-500">—</span>}<span><strong className="block">{user.name}</strong><span className="text-xs text-slate-500">ID {user.unique_id ?? user.id}</span></span></span></td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3"><select value={user.role} onChange={(event) => changeRole(user, event.target.value)} className="rounded-md border border-slate-300 px-2 py-1.5 capitalize"><option value="student">Student</option><option value="staff">Staff</option><option value="admin">Admin</option></select></td>
                    <td className="px-4 py-3">{user.department || "—"}</td>
                    <td className="px-4 py-3"><button onClick={() => remove(user)} className="rounded-md border border-red-200 px-3 py-1.5 text-red-700 hover:bg-red-50">Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!users.length && <p className="p-6 text-slate-500">No accounts found.</p>}
          </div>
          </>
        )}
      </section>
    </main>
  );
}
