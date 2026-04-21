import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "./Toast";

const navByRole = {
  admin: [
    { to: "/dashboard", icon: "⊞", label: "대시보드" },
    { to: "/attendance", icon: "✓", label: "출결 현황" },
    { to: "/salary", icon: "₩", label: "급여 관리" },
    { to: "/notices", icon: "📢", label: "공지사항" },
    { to: "/members", icon: "👥", label: "구성원 관리" },
  ],
  teacher: [
    { to: "/dashboard", icon: "⊞", label: "대시보드" },
    { to: "/checkin", icon: "✓", label: "출석 체크" },
    { to: "/my-salary", icon: "₩", label: "내 급여 현황" },
    { to: "/notices", icon: "📢", label: "공지사항" },
  ],
  student: [
    { to: "/dashboard", icon: "⊞", label: "대시보드" },
    { to: "/my-attendance", icon: "📋", label: "내 출결 현황" },
    { to: "/notices", icon: "📢", label: "공지사항" },
  ],
};

function getInitials(name = "") {
  return name.slice(0, 2);
}

export default function Layout({ children, title }) {
  const { userProfile, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const role = userProfile?.role || "student";
  const navItems = navByRole[role] || [];

  async function handleLogout() {
    await logout();
    toast("로그아웃되었습니다.");
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>단비학교</h1>
          <p>통합 관리 시스템</p>
        </div>
        <nav className="sidebar-nav">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
            >
              <span style={{ fontSize: 17 }}>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-info">
            <div className="avatar">{getInitials(userProfile?.displayName)}</div>
            <div>
              <div className="user-name">{userProfile?.displayName}</div>
              <div className="user-role">
                {role === "admin" ? "관리자" : role === "teacher" ? "교사" : "학생"}
              </div>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>로그아웃</button>
        </div>
      </aside>
      <div className="main-content">
        <div className="topbar">
          <span className="topbar-title">{title}</span>
          <div className="topbar-actions">
            <span className={`badge badge-${role}`}>
              {role === "admin" ? "관리자" : role === "teacher" ? "교사" : "학생"}
            </span>
            <button
              className="btn btn-sm"
              onClick={handleLogout}
              style={{ marginLeft: 8 }}
            >
              🚪 로그아웃
            </button>
          </div>
        </div>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}