import React, { useState } from "react";
import Layout from "../components/Layout";
import { useAuth } from "../contexts/AuthContext";
import { useAttendance, useUsers } from "../hooks/useFirestore";
import { useToast } from "../components/Toast";
import { DEFAULT_PERIODS, STATUS_LABELS, STATUS_BADGE_CLASS } from "../utils/constants";
import { doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import * as XLSX from "xlsx";

function AttendanceControl({ studentId, status, onChange }) {
  return (
    <div className="att-controls">
      {["present", "late", "absent"].map(s => (
        <button
          key={s}
          className={`att-btn att-btn-${s} ${status === s ? "active" : ""}`}
          onClick={() => onChange(s)}
        >
          {STATUS_LABELS[s]}
        </button>
      ))}
    </div>
  );
}

export default function CheckinPage() {
  const { userProfile, currentUser } = useAuth();
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [selectedPeriod, setSelectedPeriod] = useState(DEFAULT_PERIODS[0].id);
  const [localRecords, setLocalRecords] = useState({});
  const [saving, setSaving] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const { records, loading } = useAttendance(date, selectedPeriod);
  const { users } = useUsers();
  const students = users.filter(u => u.role === "student");
  const subject = userProfile?.subject || "";

  const merged = { ...records, ...localRecords };
  const hasExistingRecord = Object.keys(records).length > 0;

  function handleChange(studentId, status) {
    setLocalRecords(prev => ({ ...prev, [studentId]: status }));
  }

  function handleBulkPresent() {
    const all = {};
    students.forEach(s => { all[s.uid] = "present"; });
    setLocalRecords(all);
  }

  function handlePeriodChange(periodId) {
    setSelectedPeriod(periodId);
    setLocalRecords({});
    setIsEditMode(false);
  }

  function handleDateChange(newDate) {
    setDate(newDate);
    setLocalRecords({});
    setIsEditMode(false);
  }

  function startEdit() {
    setLocalRecords({ ...records });
    setIsEditMode(true);
  }

  function cancelEdit() {
    setLocalRecords({});
    setIsEditMode(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const key = `${date}_p${selectedPeriod}`;
      await setDoc(doc(db, "attendance", key), {
        date,
        periodId: selectedPeriod,
        teacherUid: currentUser.uid,
        teacherName: userProfile.displayName,
        subject: subject,
        records: merged,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      setLocalRecords({});
      setIsEditMode(false);
      toast(
        hasExistingRecord
          ? "출석부가 수정되었습니다!"
          : "출석부가 저장되었습니다. +2시간 급여 반영됨",
        "success"
      );
    } catch (err) {
      toast("저장 실패. 다시 시도해주세요.", "error");
    }
    setSaving(false);
  }

  async function handleDeleteRecord() {
    if (!window.confirm("이 교시의 출결 기록을 삭제하시겠습니까?")) return;
    try {
      const key = `${date}_p${selectedPeriod}`;
      await deleteDoc(doc(db, "attendance", key));
      setLocalRecords({});
      setIsEditMode(false);
      toast("출결 기록이 삭제되었습니다.");
    } catch {
      toast("삭제 실패. 다시 시도해주세요.", "error");
    }
  }

  function handleExcelDownload() {
    const period = DEFAULT_PERIODS.find(p => p.id === selectedPeriod);
    const wb = XLSX.utils.book_new();

    const rows = [
      [`${date} ${period?.name} (${period?.time}) 출결 현황`],
      [`담당 교사: ${userProfile?.displayName || ""}${subject ? ` / 과목: ${subject}` : ""}`],
      [],
      ["이름", "학년/반", "출결 상태"],
    ];

    students.forEach(s => {
      const status = merged[s.uid] || "미체크";
      const statusLabel = status === "present" ? "출석" : status === "absent" ? "결석" : status === "late" ? "지각" : "미체크";
      rows.push([s.displayName, s.grade || "", statusLabel]);
    });

    // 요약
    const presentCnt = Object.values(merged).filter(v => v === "present").length;
    const absentCnt = Object.values(merged).filter(v => v === "absent").length;
    const lateCnt = Object.values(merged).filter(v => v === "late").length;
    rows.push([]);
    rows.push(["출석", "지각", "결석", "전체"]);
    rows.push([presentCnt, lateCnt, absentCnt, students.length]);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 14 }, { wch: 12 }, { wch: 12 }];
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
    ];
    XLSX.utils.book_append_sheet(wb, ws, period?.name || "출석부");

    const fileName = `출석부_${date}_${period?.name}_${subject || userProfile?.displayName}.xlsx`;
    XLSX.writeFile(wb, fileName);
  }

  const presentCount = Object.values(merged).filter(v => v === "present").length;
  const absentCount = Object.values(merged).filter(v => v === "absent").length;
  const lateCount = Object.values(merged).filter(v => v === "late").length;

  return (
    <Layout title="출석 체크">
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">날짜</label>
            <input
              type="date"
              className="form-input"
              style={{ width: 160 }}
              value={date}
              onChange={e => handleDateChange(e.target.value)}
            />
          </div>
          {subject && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 2 }}>
              <span className="badge badge-teacher" style={{ fontSize: 13 }}>📚 {subject}</span>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>교시 선택</div>
        <div className="period-grid">
          {DEFAULT_PERIODS.map(p => (
            <div
              key={p.id}
              className={`period-card ${selectedPeriod === p.id ? "active" : ""}`}
              onClick={() => handlePeriodChange(p.id)}
            >
              <div className="period-num">{p.name}</div>
              <div className="period-time">{p.time}</div>
              <div className="period-time" style={{ marginTop: 4, color: "var(--success)", fontWeight: 700 }}>+2h</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {DEFAULT_PERIODS.find(p => p.id === selectedPeriod)?.name} 출석부
              {subject && (
                <span className="badge badge-teacher" style={{ fontSize: 10 }}>📚 {subject}</span>
              )}
              {hasExistingRecord && !isEditMode && (
                <span className="badge badge-present" style={{ fontSize: 10 }}>저장됨</span>
              )}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
              출석 {presentCount} · 지각 {lateCount} · 결석 {absentCount} / 전체 {students.length}명
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {hasExistingRecord && (
              <button className="btn btn-sm btn-primary" onClick={handleExcelDownload}>
                📥 엑셀
              </button>
            )}
            {hasExistingRecord && !isEditMode ? (
              <>
                <button className="btn btn-sm btn-primary" onClick={startEdit}>✏️ 수정</button>
                <button className="btn btn-sm btn-danger" onClick={handleDeleteRecord}>🗑 삭제</button>
              </>
            ) : (
              <>
                <button className="btn btn-sm" onClick={handleBulkPresent}>전체 출석</button>
                {isEditMode && (
                  <button className="btn btn-sm" onClick={cancelEdit}>취소</button>
                )}
                <button
                  className="btn btn-sm btn-primary"
                  onClick={handleSave}
                  disabled={saving || Object.keys(merged).length === 0}
                >
                  {saving ? "저장 중..." : isEditMode ? "💾 수정 완료" : "💾 저장 완료"}
                </button>
              </>
            )}
          </div>
        </div>

        {!isEditMode && hasExistingRecord ? null : (
          <div className="salary-banner">
            <p>출석 체크 저장 시</p>
            <strong>+2시간이 급여명세에 자동 반영됩니다</strong>
          </div>
        )}

        {loading ? (
          <div className="spinner" />
        ) : students.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            등록된 학생이 없습니다.<br />관리자가 학생 계정을 먼저 생성해야 합니다.
          </div>
        ) : (
          students.map(s => (
            <div className="att-row" key={s.uid}>
              <div>
                <div style={{ fontWeight: 500 }}>{s.displayName}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{s.grade}</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {merged[s.uid] && (
                  <span className={`badge ${STATUS_BADGE_CLASS[merged[s.uid]]}`}>
                    {STATUS_LABELS[merged[s.uid]]}
                  </span>
                )}
                {(!hasExistingRecord || isEditMode) && (
                  <AttendanceControl
                    studentId={s.uid}
                    status={merged[s.uid]}
                    onChange={status => handleChange(s.uid, status)}
                  />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}