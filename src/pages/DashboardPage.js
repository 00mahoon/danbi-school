import React from "react";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { useAllAttendance, useStudentAttendance, useNotices } from "../hooks/useFirestore";
import { DEFAULT_PERIODS, HOURLY_RATE } from "../utils/constants";

function AdminDashboard({ allAttendance, notices }) {
  const today = new Date().toISOString().slice(0, 10);

  let presentToday = 0;
  allAttendance.forEach(r => {
    if (r.date === today) {
      Object.values(r.records || {}).forEach(v => { if (v === "present") presentToday++; });
    }
  });

  const checkedPeriodsToday = allAttendance.filter(
    r => r.date === today && Object.keys(r.records || {}).length > 0
  ).length;

  return (
    <>
      <div className="stat-grid stat-grid-4">
        <div className="stat-card">
          <div className="stat-label">오늘 교시 체크</div>
          <div className="stat-value purple">{checkedPeriodsToday}/{DEFAULT_PERIODS.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">오늘 출석 횟수</div>
          <div className="stat-value green">{presentToday}회</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">전체 출결 기록</div>
          <div className="stat-value blue">{allAttendance.length}건</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">공지사항</div>
          <div className="stat-value amber">{notices.length}건</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title">오늘 교시 현황 ({today})</div>
          </div>
          {DEFAULT_PERIODS.map(p => {
            const key = `${today}_p${p.id}`;
            const rec = allAttendance.find(r => r.id === key);
            const cnt = Object.keys(rec?.records || {}).length;
            return (
              <div className="att-row" key={p.id}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{p.time}</div>
                </div>
                <span className={`badge ${cnt > 0 ? "badge-present" : "badge-pending"}`}>
                  {cnt > 0 ? `${cnt}명 기록됨` : "미체크"}
                </span>
              </div>
            );
          })}
        </div>
        <div className="card">
          <div className="card-header">
            <div className="card-title">최근 공지사항</div>
          </div>
          {notices.slice(0, 4).map(n => (
            <div className="att-row" key={n.id}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 14 }}>{n.title}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {n.createdAt?.toDate?.()?.toLocaleDateString("ko-KR") || ""}
                </div>
              </div>
            </div>
          ))}
          {notices.length === 0 && <div className="empty-state" style={{ padding: "20px 0" }}>공지사항이 없습니다.</div>}
        </div>
      </div>
    </>
  );
}

function TeacherDashboard({ userProfile, allAttendance }) {
  const mySessions = allAttendance.filter(r => {
    return r.teacherUid === userProfile.uid && Object.keys(r.records || {}).length > 0;
  });
  const totalHours = mySessions.length * 2;
  const totalPay = totalHours * HOURLY_RATE;

  return (
    <>
      <div className="stat-grid stat-grid-3">
        <div className="stat-card">
          <div className="stat-label">누적 수업시간</div>
          <div className="stat-value green">{totalHours}h</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">이번 달 예상 급여</div>
          <div className="stat-value purple">{totalPay.toLocaleString()}원</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">시간당 단가</div>
          <div className="stat-value blue">{HOURLY_RATE.toLocaleString()}원</div>
        </div>
      </div>
      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>이번 달 수업 기록</div>
        {mySessions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            출석 체크 기록이 없습니다.<br />출석 체크 메뉴에서 기록을 시작하세요.
          </div>
        ) : (
          <table>
            <thead>
              <tr><th>날짜</th><th>교시</th><th>수업 시간</th><th>출석 학생</th></tr>
            </thead>
            <tbody>
              {mySessions.slice(0, 10).map(s => {
                const period = DEFAULT_PERIODS.find(p => p.id === parseInt(s.periodId));
                const presentCnt = Object.values(s.records || {}).filter(v => v === "present").length;
                return (
                  <tr key={s.id}>
                    <td>{s.date}</td>
                    <td>{period?.name}</td>
                    <td>{period?.time}</td>
                    <td><span className="badge badge-present">{presentCnt}명</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function StudentDashboard({ uid, notices }) {
  const { records, counts, loading } = useStudentAttendance(uid);

  return (
    <>
      <div className="stat-grid stat-grid-3">
        <div className="stat-card">
          <div className="stat-label">출석</div>
          <div className="stat-value green">{counts.present}회</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">지각</div>
          <div className="stat-value amber">{counts.late}회</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">결석</div>
          <div className="stat-value red">{counts.absent}회</div>
        </div>
      </div>
      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>최근 공지사항</div>
        {notices.slice(0, 3).map(n => (
          <div className="att-row" key={n.id}>
            <div style={{ fontWeight: 500, fontSize: 14 }}>{n.title}</div>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {n.createdAt?.toDate?.()?.toLocaleDateString("ko-KR") || ""}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

export default function DashboardPage() {
  const { userProfile, currentUser } = useAuth();
  const { data: allAttendance } = useAllAttendance();
  const { notices } = useNotices();
  const role = userProfile?.role;

  return (
    <Layout title="대시보드">
      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20 }}>
        안녕하세요, {userProfile?.displayName}님 👋
      </h2>
      {role === "admin" && <AdminDashboard allAttendance={allAttendance} notices={notices} />}
      {role === "teacher" && <TeacherDashboard userProfile={userProfile} allAttendance={allAttendance} />}
      {role === "student" && <StudentDashboard uid={currentUser.uid} notices={notices} />}
    </Layout>
  );
}