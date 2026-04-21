import React, { useState } from "react";
import Layout from "../components/Layout";
import { useAllAttendance, useUsers } from "../hooks/useFirestore";
import { DEFAULT_PERIODS, STATUS_LABELS, STATUS_BADGE_CLASS } from "../utils/constants";
import { exportAttendanceReport } from "../utils/exportExcel";
import { doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useToast } from "../components/Toast";

export default function AttendancePage() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [periodFilter, setPeriodFilter] = useState("all");
  const [editMode, setEditMode] = useState(null); // "date_pId"
  const [editRecords, setEditRecords] = useState({});
  const toast = useToast();

  const { data: allAttendance, loading } = useAllAttendance();
  const { users } = useUsers();
  const students = users.filter(u => u.role === "student");

  const periods = periodFilter === "all"
    ? DEFAULT_PERIODS
    : DEFAULT_PERIODS.filter(p => p.id === parseInt(periodFilter));

  function getRecord(periodId) {
    return allAttendance.find(r => r.id === `${date}_p${periodId}`);
  }

  function handleExport() {
    exportAttendanceReport(date, DEFAULT_PERIODS, students, allAttendance);
  }

  function startEdit(period, records) {
    const key = `${date}_p${period.id}`;
    setEditMode(key);
    setEditRecords({ ...records });
  }

  function cancelEdit() {
    setEditMode(null);
    setEditRecords({});
  }

  async function saveEdit(period) {
    const key = `${date}_p${period.id}`;
    try {
      await setDoc(doc(db, "attendance", key), {
        date,
        periodId: period.id,
        records: editRecords,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      toast("출결이 수정되었습니다!", "success");
      setEditMode(null);
      setEditRecords({});
    } catch {
      toast("저장 실패. 다시 시도해주세요.", "error");
    }
  }

  async function handleDelete(period) {
    const key = `${date}_p${period.id}`;
    if (!window.confirm(`${date} ${period.name} 출결 기록을 삭제하시겠습니까?`)) return;
    try {
      await deleteDoc(doc(db, "attendance", key));
      toast("출결 기록이 삭제되었습니다.");
    } catch {
      toast("삭제 실패. 다시 시도해주세요.", "error");
    }
  }

  async function handleAdd(period) {
    const key = `${date}_p${period.id}`;
    const initialRecords = {};
    students.forEach(s => { initialRecords[s.uid] = "present"; });
    try {
      await setDoc(doc(db, "attendance", key), {
        date,
        periodId: period.id,
        records: initialRecords,
        updatedAt: serverTimestamp(),
      });
      toast(`${period.name} 출결이 추가되었습니다!`, "success");
    } catch {
      toast("추가 실패. 다시 시도해주세요.", "error");
    }
  }

  return (
    <Layout title="출결 현황">
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">날짜</label>
              <input
                type="date"
                className="form-input"
                style={{ width: 160 }}
                value={date}
                onChange={e => { setDate(e.target.value); cancelEdit(); }}
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">교시</label>
              <select
                className="form-select"
                style={{ width: 130 }}
                value={periodFilter}
                onChange={e => setPeriodFilter(e.target.value)}
              >
                <option value="all">전체 교시</option>
                {DEFAULT_PERIODS.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <button className="btn btn-sm btn-primary" onClick={handleExport}>
            📥 엑셀 다운로드
          </button>
        </div>
      </div>

      {loading ? <div className="spinner" /> : (
        periods.map(period => {
          const rec = getRecord(period.id);
          const records = rec?.records || {};
          const key = `${date}_p${period.id}`;
          const isEditing = editMode === key;

          const presentCnt = Object.values(records).filter(v => v === "present").length;
          const absentCnt = Object.values(records).filter(v => v === "absent").length;
          const lateCnt = Object.values(records).filter(v => v === "late").length;

          return (
            <div className="card" key={period.id}>
              <div className="card-header">
                <div>
                  <div className="card-title">{period.name} ({period.time})</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                    {rec
                      ? `출석 ${presentCnt} · 지각 ${lateCnt} · 결석 ${absentCnt} · 미체크 ${students.length - Object.keys(records).length}`
                      : "출결 기록 없음"
                    }
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {rec ? (
                    <>
                      {isEditing ? (
                        <>
                          <button className="btn btn-sm btn-primary" onClick={() => saveEdit(period)}>💾 저장</button>
                          <button className="btn btn-sm" onClick={cancelEdit}>취소</button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn-sm btn-primary" onClick={() => startEdit(period, records)}>✏️ 수정</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(period)}>🗑 삭제</button>
                        </>
                      )}
                    </>
                  ) : (
                    <button className="btn btn-sm btn-success" onClick={() => handleAdd(period)}>➕ 출결 추가</button>
                  )}
                </div>
              </div>

              {students.length === 0 ? (
                <div className="empty-state" style={{ padding: "16px 0" }}>등록된 학생이 없습니다.</div>
              ) : !rec ? (
                <div className="empty-state" style={{ padding: "24px 0" }}>
                  <div className="empty-state-icon">📋</div>
                  이 교시의 출결 기록이 없습니다.<br />
                  <span style={{ fontSize: 13 }}>➕ 출결 추가 버튼으로 추가하세요.</span>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>이름</th>
                        <th>학년/반</th>
                        <th>출결 상태</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map(s => {
                        const status = isEditing ? editRecords[s.uid] : records[s.uid];
                        return (
                          <tr key={s.uid}>
                            <td style={{ fontWeight: 500 }}>{s.displayName}</td>
                            <td style={{ color: "var(--text-muted)" }}>{s.grade || "-"}</td>
                            <td>
                              {isEditing ? (
                                <div style={{ display: "flex", gap: 6 }}>
                                  {["present", "late", "absent"].map(s2 => (
                                    <button
                                      key={s2}
                                      className={`att-btn att-btn-${s2} ${status === s2 ? "active" : ""}`}
                                      onClick={() => setEditRecords(prev => ({ ...prev, [s.uid]: s2 }))}
                                    >
                                      {STATUS_LABELS[s2]}
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <span className={`badge ${STATUS_BADGE_CLASS[status] || "badge-pending"}`}>
                                  {STATUS_LABELS[status] || "미체크"}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })
      )}
    </Layout>
  );
}