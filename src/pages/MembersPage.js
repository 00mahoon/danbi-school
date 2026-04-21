import React, { useState } from "react";
import Layout from "../components/Layout";
import { useUsers, useAllAttendance, useStudentAttendance } from "../hooks/useFirestore";
import { ROLE_LABELS, DEFAULT_PERIODS, STATUS_LABELS, STATUS_BADGE_CLASS, HOURLY_RATE } from "../utils/constants";
import { useAuth } from "../contexts/AuthContext";
import { exportTeacherSalary } from "../utils/exportExcel";
import { doc, updateDoc, deleteDoc, setDoc } from "firebase/firestore";
import { db, auth } from "../firebase";
import { useToast } from "../components/Toast";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";

export default function MembersPage() {
  const { users, loading } = useUsers();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [newStudent, setNewStudent] = useState({ displayName: "", age: "", phone: "", email: "" });
  const [addingStudent, setAddingStudent] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [editData, setEditData] = useState({});
  const toast = useToast();

  const pending = users.filter(u => u.status === "pending");
  const approved = users.filter(u => u.status === "approved" || u.status === undefined || u.status === null || !u.status);
  const teachers = approved.filter(u => u.role === "teacher");
  const students = approved.filter(u => u.role === "student");
  const admins = approved.filter(u => u.role === "admin");

  const filtered = approved.filter(u => {
    const matchRole = filter === "all" || u.role === filter;
    const matchSearch = u.displayName?.includes(search) || u.email?.includes(search);
    return matchRole && matchSearch;
  });

  async function handleApprove(uid) {
    await updateDoc(doc(db, "users", uid), { status: "approved" });
    toast("승인되었습니다!", "success");
  }

  async function handleReject(uid) {
    if (!window.confirm("이 가입 신청을 거절하시겠습니까?")) return;
    await updateDoc(doc(db, "users", uid), { status: "rejected" });
    toast("거절되었습니다.");
  }

  async function handleDelete(uid, displayName) {
    if (!window.confirm(`${displayName}님을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`)) return;
    try {
      await deleteDoc(doc(db, "users", uid));
      toast(`${displayName}님이 삭제되었습니다.`, "success");
    } catch (err) {
      toast("삭제 실패. 다시 시도해주세요.", "error");
    }
  }

  function startEdit(u) {
    setEditUser(u.uid);
    setEditData({
      displayName: u.displayName || "",
      age: u.age || "",
      phone: u.phone || "",
      grade: u.grade || "",
      subject: u.subject || "",
      role: u.role || "student",
    });
  }

  async function handleEditSave(uid) {
    try {
      await updateDoc(doc(db, "users", uid), editData);
      toast("수정되었습니다!", "success");
      setEditUser(null);
    } catch {
      toast("수정 실패. 다시 시도해주세요.", "error");
    }
  }

  async function handleAddStudent() {
    if (!newStudent.displayName || !newStudent.email) {
      toast("이름과 이메일은 필수입니다.", "error");
      return;
    }
    setAddingStudent(true);
    try {
      const tempPassword = "danbi1234!";
      const adminEmail = auth.currentUser.email;
      const adminPassword = prompt("관리자 비밀번호를 입력하세요 (학생 추가 후 자동 재로그인됩니다):");
      if (!adminPassword) {
        setAddingStudent(false);
        return;
      }
      const cred = await createUserWithEmailAndPassword(auth, newStudent.email, tempPassword);
      await setDoc(doc(db, "users", cred.user.uid), {
        uid: cred.user.uid,
        email: newStudent.email,
        displayName: newStudent.displayName,
        age: newStudent.age || "",
        phone: newStudent.phone || "",
        role: "student",
        status: "approved",
        createdAt: new Date(),
        grade: "",
        subject: "",
      });
      await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
      toast(`${newStudent.displayName} 학생 추가 완료! 임시 비밀번호: danbi1234!`, "success");
      setNewStudent({ displayName: "", age: "", phone: "", email: "" });
      setShowAddStudent(false);
    } catch (err) {
      const msgs = {
        "auth/email-already-in-use": "이미 사용 중인 이메일입니다.",
        "auth/invalid-email": "올바른 이메일 형식이 아닙니다.",
        "auth/wrong-password": "관리자 비밀번호가 틀렸습니다.",
      };
      toast(msgs[err.code] || "추가 실패. 다시 시도해주세요.", "error");
    }
    setAddingStudent(false);
  }

  function getInitials(name = "") { return name.slice(0, 2); }

  return (
    <Layout title="구성원 관리">
      {pending.length > 0 && (
        <div className="card" style={{ marginBottom: 20, borderColor: "var(--warning)", borderWidth: 2 }}>
          <div className="card-header">
            <div className="card-title" style={{ color: "var(--warning)" }}>
              ⏳ 승인 대기 중 ({pending.length}명)
            </div>
          </div>
          {pending.map(u => (
            <div className="att-row" key={u.uid}>
              <div>
                <div style={{ fontWeight: 600 }}>{u.displayName}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {u.email} · {ROLE_LABELS[u.role]} · {u.subject || u.grade || ""}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-sm btn-success" onClick={() => handleApprove(u.uid)}>✓ 승인</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleReject(u.uid)}>✗ 거절</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="stat-grid stat-grid-3" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">교사</div>
          <div className="stat-value blue">{teachers.length}명</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">학생</div>
          <div className="stat-value green">{students.length}명</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">관리자</div>
          <div className="stat-value purple">{admins.length}명</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">구성원 목록</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-sm btn-success"
              onClick={() => setShowAddStudent(s => !s)}
            >
              ➕ 학생 추가
            </button>
            <input
              className="form-input"
              style={{ width: 160, padding: "6px 10px", fontSize: 13 }}
              placeholder="이름/이메일 검색"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            <select
              className="form-select"
              style={{ width: 110 }}
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="all">전체</option>
              <option value="admin">관리자</option>
              <option value="teacher">교사</option>
              <option value="student">학생</option>
            </select>
          </div>
        </div>

        {showAddStudent && (
          <div style={{
            background: "var(--surface-2)", borderRadius: "var(--radius-md)",
            padding: 20, marginBottom: 20, border: "1px solid var(--border)"
          }}>
            <div style={{ fontWeight: 700, marginBottom: 14, fontSize: 14 }}>📝 새 학생 추가</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">이름 *</label>
                <input
                  className="form-input"
                  value={newStudent.displayName}
                  onChange={e => setNewStudent(p => ({ ...p, displayName: e.target.value }))}
                  placeholder="홍길동"
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">나이</label>
                <input
                  className="form-input"
                  value={newStudent.age}
                  onChange={e => setNewStudent(p => ({ ...p, age: e.target.value }))}
                  placeholder="13"
                  type="number"
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">휴대폰 번호</label>
                <input
                  className="form-input"
                  value={newStudent.phone}
                  onChange={e => setNewStudent(p => ({ ...p, phone: e.target.value }))}
                  placeholder="010-0000-0000"
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">이메일 *</label>
                <input
                  className="form-input"
                  value={newStudent.email}
                  onChange={e => setNewStudent(p => ({ ...p, email: e.target.value }))}
                  placeholder="student@danbi.school"
                  type="email"
                />
              </div>
            </div>
            <div className="alert alert-info" style={{ marginTop: 12, marginBottom: 12 }}>
              💡 임시 비밀번호 <strong>danbi1234!</strong> 로 생성됩니다. 학생에게 알려주세요!
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button className="btn btn-sm" onClick={() => setShowAddStudent(false)}>취소</button>
              <button className="btn btn-sm btn-primary" onClick={handleAddStudent} disabled={addingStudent}>
                {addingStudent ? "추가 중..." : "✓ 학생 추가"}
              </button>
            </div>
          </div>
        )}

        {loading ? <div className="spinner" /> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>이름</th>
                  <th>역할</th>
                  <th>이메일</th>
                  <th>나이</th>
                  <th>휴대폰</th>
                  <th>추가정보</th>
                  <th>가입일</th>
                  <th>관리</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(u => (
                  <tr key={u.uid}>
                    {editUser === u.uid ? (
                      <>
                        <td>
                          <input
                            className="form-input"
                            style={{ padding: "4px 8px", fontSize: 13 }}
                            value={editData.displayName}
                            onChange={e => setEditData(p => ({ ...p, displayName: e.target.value }))}
                          />
                        </td>
                        <td>
                          <select
                            className="form-select"
                            style={{ padding: "4px 8px", fontSize: 13 }}
                            value={editData.role}
                            onChange={e => setEditData(p => ({ ...p, role: e.target.value }))}
                          >
                            <option value="admin">관리자</option>
                            <option value="teacher">교사</option>
                            <option value="student">학생</option>
                          </select>
                        </td>
                        <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{u.email}</td>
                        <td>
                          <input
                            className="form-input"
                            style={{ padding: "4px 8px", fontSize: 13, width: 70 }}
                            value={editData.age}
                            onChange={e => setEditData(p => ({ ...p, age: e.target.value }))}
                            placeholder="나이"
                            type="number"
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            style={{ padding: "4px 8px", fontSize: 13 }}
                            value={editData.phone}
                            onChange={e => setEditData(p => ({ ...p, phone: e.target.value }))}
                            placeholder="010-0000-0000"
                          />
                        </td>
                        <td>
                          <input
                            className="form-input"
                            style={{ padding: "4px 8px", fontSize: 13 }}
                            value={editData.role === "teacher" ? editData.subject : editData.grade}
                            onChange={e => setEditData(p => ({
                              ...p,
                              subject: editData.role === "teacher" ? e.target.value : "",
                              grade: editData.role === "student" ? e.target.value : "",
                            }))}
                            placeholder={editData.role === "teacher" ? "과목" : "학년/반"}
                          />
                        </td>
                        <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {u.createdAt?.toDate?.()?.toLocaleDateString("ko-KR") || "-"}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="btn btn-sm btn-primary" onClick={() => handleEditSave(u.uid)}>💾 저장</button>
                            <button className="btn btn-sm" onClick={() => setEditUser(null)}>취소</button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{
                              width: 32, height: 32, borderRadius: "50%",
                              background: "var(--primary-light)", color: "var(--primary-dark)",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 12, fontWeight: 700, flexShrink: 0
                            }}>
                              {getInitials(u.displayName)}
                            </div>
                            <span style={{ fontWeight: 500 }}>{u.displayName}</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge badge-${u.role}`}>
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        </td>
                        <td style={{ color: "var(--text-muted)", fontSize: 13 }}>{u.email}</td>
                        <td style={{ fontSize: 13, color: "var(--text-muted)" }}>{u.age || "-"}</td>
                        <td style={{ fontSize: 13, color: "var(--text-muted)" }}>{u.phone || "-"}</td>
                        <td style={{ fontSize: 13, color: "var(--text-muted)" }}>
                          {u.subject || u.grade || "-"}
                        </td>
                        <td style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          {u.createdAt?.toDate?.()?.toLocaleDateString("ko-KR") || "-"}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="btn btn-sm btn-primary" onClick={() => startEdit(u)}>✏️ 수정</button>
                            <button className="btn btn-sm btn-danger" onClick={() => handleDelete(u.uid, u.displayName)}>🗑 삭제</button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", color: "var(--text-muted)", padding: "24px 0" }}>
                      검색 결과가 없습니다.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="alert alert-info">
        💡 첫 번째 관리자 계정은 Firebase 콘솔 → Firestore → users 컬렉션에서 직접 status를 "approved"로, role을 "admin"으로 변경하세요.
      </div>
    </Layout>
  );
}

export function MyAttendancePage() {
  const { currentUser } = useAuth();
  const { records, counts, loading } = useStudentAttendance(currentUser?.uid);

  const totalSessions = records.length;
  const attendanceRate = totalSessions > 0
    ? Math.round((counts.present / totalSessions) * 100)
    : 0;

  return (
    <Layout title="내 출결 현황">
      <div className="stat-grid stat-grid-4" style={{ marginBottom: 20 }}>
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
        <div className="stat-card">
          <div className="stat-label">출석률</div>
          <div className="stat-value purple">{attendanceRate}%</div>
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>출결 기록</div>
        {loading ? <div className="spinner" /> : records.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            아직 출결 기록이 없습니다.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>날짜</th><th>교시</th><th>시간</th><th>상태</th></tr>
              </thead>
              <tbody>
                {records.map((r, i) => {
                  const period = DEFAULT_PERIODS.find(p => p.id === parseInt(r.periodId));
                  return (
                    <tr key={i}>
                      <td>{r.date}</td>
                      <td>{period?.name || r.periodId + "교시"}</td>
                      <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{period?.time}</td>
                      <td>
                        <span className={`badge ${STATUS_BADGE_CLASS[r.status] || "badge-pending"}`}>
                          {STATUS_LABELS[r.status] || r.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}

export function MySalaryPage() {
  const { currentUser, userProfile } = useAuth();
  const { data: allAttendance, loading } = useAllAttendance();

  const mySessions = allAttendance.filter(
    r => r.teacherUid === currentUser?.uid && Object.keys(r.records || {}).length > 0
  );
  const totalHours = mySessions.length * 2;
  const totalPay = totalHours * HOURLY_RATE;

  function handleExport() {
    const sessions = mySessions.map(s => {
      const period = DEFAULT_PERIODS.find(p => p.id === parseInt(s.periodId));
      return { date: s.date, period, records: s.records };
    });
    exportTeacherSalary(userProfile, sessions, HOURLY_RATE);
  }

  return (
    <Layout title="내 급여 현황">
      <div className="stat-grid stat-grid-3" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">총 수업 교시</div>
          <div className="stat-value purple">{mySessions.length}교시</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">총 수업시간</div>
          <div className="stat-value green">{totalHours}시간</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">이번 달 급여</div>
          <div className="stat-value blue">{totalPay.toLocaleString()}원</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="card-title">수업 기록 상세</div>
          <button className="btn btn-sm btn-primary" onClick={handleExport}>
            📥 엑셀 다운로드
          </button>
        </div>

        <div className="salary-banner">
          <p>시간당 단가</p>
          <strong>{HOURLY_RATE.toLocaleString()}원 × {totalHours}시간 = {totalPay.toLocaleString()}원</strong>
        </div>

        {loading ? <div className="spinner" /> : mySessions.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">₩</div>
            수업 기록이 없습니다.<br />출석 체크 후 자동 반영됩니다.
          </div>
        ) : (
          <table>
            <thead>
              <tr><th>날짜</th><th>교시</th><th>시간</th><th>출석 학생</th><th>수업시간</th></tr>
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
                    <td style={{ color: "var(--success)", fontWeight: 700 }}>2h ✓</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  );
}