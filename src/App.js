import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ToastProvider } from "./components/Toast";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import AttendancePage from "./pages/AttendancePage";
import CheckinPage from "./pages/CheckinPage";
import SalaryPage from "./pages/SalaryPage";
import NoticesPage, { PublicNoticesPage } from "./pages/NoticesPage";
import MembersPage, { MyAttendancePage, MySalaryPage } from "./pages/MembersPage";
import "./index.css";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/public-notices" element={<PublicNoticesPage />} />
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={
              <ProtectedRoute><DashboardPage /></ProtectedRoute>
            } />
            <Route path="/notices" element={
              <ProtectedRoute><NoticesPage /></ProtectedRoute>
            } />
            <Route path="/attendance" element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AttendancePage />
              </ProtectedRoute>
            } />
            <Route path="/salary" element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <SalaryPage />
              </ProtectedRoute>
            } />
            <Route path="/members" element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <MembersPage />
              </ProtectedRoute>
            } />
            <Route path="/checkin" element={
              <ProtectedRoute allowedRoles={["teacher", "admin"]}>
                <CheckinPage />
              </ProtectedRoute>
            } />
            <Route path="/my-salary" element={
              <ProtectedRoute allowedRoles={["teacher"]}>
                <MySalaryPage />
              </ProtectedRoute>
            } />
            <Route path="/my-attendance" element={
              <ProtectedRoute allowedRoles={["student"]}>
                <MyAttendancePage />
              </ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}