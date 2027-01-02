import { Route, Routes } from "react-router-dom";
import AdminRegister from "../pages/AdminRegister.jsx";
import AdminFeedback from "../pages/AdminFeedback.jsx";
import AdminDirectory from "../pages/AdminDirectory.jsx";
import AdminUsers from "../pages/AdminUsers.jsx";
import Dashboard from "../pages/Dashboard.jsx";
import Landing from "../pages/Landing.jsx";
import Login from "../pages/Login.jsx";
import NotFound from "../pages/NotFound.jsx";
import Profile from "../pages/Profile.jsx";
import Register from "../pages/Register.jsx";
import Requests from "../pages/Requests.jsx";
import RequestHistory from "../pages/RequestHistory.jsx";
import Terms from "../pages/Terms.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/register/admin" element={<AdminRegister />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute roles={["admin"]}><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/feedback" element={<ProtectedRoute roles={["admin"]}><AdminFeedback /></ProtectedRoute>} />
      <Route path="/admin/categories" element={<ProtectedRoute roles={["admin"]}><AdminDirectory dimension="category" /></ProtectedRoute>} />
      <Route path="/admin/locations" element={<ProtectedRoute roles={["admin"]}><AdminDirectory dimension="location" /></ProtectedRoute>} />
      <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />
      <Route path="/history" element={<ProtectedRoute><RequestHistory /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
