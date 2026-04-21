import React from "react";
import Layout from "../components/Layout";
import { useAllAttendance, useUsers } from "../hooks/useFirestore";
import { DEFAULT_PERIODS, HOURLY_RATE } from "../utils/constants";
import { exportTeacherSalary } from "../utils/exportExcel";

function TeacherSalaryCard({ teacher, allAttendance }) {
  const mySessions = allAttendance.filter(r => {
    return r.teacherUid === teacher.uid && Object.keys(r.records || {}).length > 0;
  });

  const totalHours = mySessions.length * 2;
  const totalPay = totalHours * HOURLY_RATE;

  function handleExport() {
    const sessions = mySessions.map(s => {
      const period = DEFAULT_PERIODS.find(p => p.id === parseInt(s.periodId));
      return { date: s.date, period, records: s.records };
    });
    exportTeacherSalary(teacher, sessions, HOURLY_RATE);
  }

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">{teacher.displayName}</div>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
            {teacher.subject || "과목 미입력"} · {teacher.email}
          </div>
        </div>
        <button className="btn btn-sm btn-primary" onClick={handleExport}>
          📥 엑셀 저장
        </button>
      </div>

      <div className="salary-banner">
        <p>이번 달 예상 급여</p>
        <strong>{totalPay.toLocaleString()}원</strong>
      </div>

      <table>
        <tbody>
          <tr>
            <td style={{ color: "var(--text-muted)" }}>시간당 단가</td>
            <td style={{ fontWeight: 500, textAlign: "right" }}>{HOURLY_RATE.toLocaleString()}원</td>
          </tr>
          <tr>
            <td style={{ color: "var(--text-muted)" }}>총 수업 교시</td>
            <td style={{ fontWeight: 500, textAlign: "right" }}>{mySessions.length}교시</td>
          </tr>
          <tr>
            <td style={{ color: "var(--text-muted)" }}>총 수업 시간</td>
            <td style={{ fontWeight: 500, textAlign: "right", color: "var(--success)" }}>{totalHours}시간</td>
          </tr>
        </tbody>
      </table>

      {mySessions.length > 0 && (
        <>
          <div className="divider" />
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: "var(--text-muted)" }}>수업 기록</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>날짜</th><th>교시</th><th>시간</th><th>출석</th><th>반영</th></tr>
              </thead>
              <tbody>
                {mySessions.map((s, i) => {
                  const period = DEFAULT_PERIODS.find(p => p.id === parseInt(s.periodId));
                  const presentCnt = Object.values(s.records || {}).filter(v => v === "present").length;
                  return (
                    <tr key={i}>
                      <td>{s.date}</td>
                      <td>{period?.name}</td>
                      <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{period?.time}</td>
                      <td><span className="badge badge-present">{presentCnt}명</span></td>
                      <td style={{ color: "var(--success)", fontWeight: 700, fontSize: 13 }}>+2h ✓</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function SalaryPage() {
  const { data: allAttendance, loading } = useAllAttendance();
  const { users } = useUsers();
  const teachers = users.filter(u => u.role === "teacher");

  const totalHoursAll = teachers.reduce((sum, t) => {
    const cnt = allAttendance.filter(r => r.teacherUid === t.uid && Object.keys(r.records || {}).length > 0).length;
    return sum + cnt * 2;
  }, 0);

  const totalPayAll = totalHoursAll * HOURLY_RATE;

  return (
    <Layout title="급여 관리">
      <div className="stat-grid stat-grid-3" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">교사 수</div>
          <div className="stat-value blue">{teachers.length}명</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">총 수업시간</div>
          <div className="stat-value green">{totalHoursAll}h</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">총 급여 (이번 달)</div>
          <div className="stat-value purple">{totalPayAll.toLocaleString()}원</div>
        </div>
      </div>

      {loading ? <div className="spinner" /> : teachers.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">👩‍🏫</div>
          등록된 교사가 없습니다.<br />교사 계정 회원가입 후 여기에 표시됩니다.
        </div>
      ) : (
        <div className="grid-2">
          {teachers.map(t => (
            <TeacherSalaryCard key={t.uid} teacher={t} allAttendance={allAttendance} />
          ))}
        </div>
      )}
    </Layout>
  );
}