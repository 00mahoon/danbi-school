import * as XLSX from "xlsx";

export function exportTeacherSalary(teacher, sessions, hourlyRate = 25000) {
  const wb = XLSX.utils.book_new();
  const totalHours = sessions.length * 2;
  const totalPay = totalHours * hourlyRate;

  const summaryData = [
    ["단비학교 교사 급여명세서"],
    [],
    ["교사명", teacher.displayName],
    ["담당 과목", teacher.subject || ""],
    ["시간당 단가", `${hourlyRate.toLocaleString()}원`],
    [],
    ["총 수업 교시", `${sessions.length}교시`],
    ["총 수업 시간", `${totalHours}시간`],
    ["이번 달 급여", `${totalPay.toLocaleString()}원`],
    [],
    ["출력일", new Date().toLocaleDateString("ko-KR")],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
  ws1["!cols"] = [{ wch: 18 }, { wch: 22 }];
  ws1["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
  XLSX.utils.book_append_sheet(wb, ws1, "급여 요약");

  const detailRows = [
    ["날짜", "교시", "수업 시간", "출석 학생 수", "결석 학생 수", "지각 학생 수", "수업 시간(h)"],
  ];

  sessions.forEach(({ date, period, records }) => {
    const values = Object.values(records || {});
    const present = values.filter(v => v === "present").length;
    const absent = values.filter(v => v === "absent").length;
    const late = values.filter(v => v === "late").length;
    detailRows.push([date, period?.name || "", period?.time || "", present, absent, late, 2]);
  });

  detailRows.push([]);
  detailRows.push(["합계", "", "", "", "", "", totalHours]);

  const ws2 = XLSX.utils.aoa_to_sheet(detailRows);
  ws2["!cols"] = [
    { wch: 14 }, { wch: 10 }, { wch: 16 },
    { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, "수업 상세 기록");

  const fileName = `${teacher.displayName}_급여명세_${new Date().toISOString().slice(0, 7)}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

export function exportAttendanceReport(date, periods, students, allAttendance) {
  const wb = XLSX.utils.book_new();

  periods.forEach(period => {
    const key = `${date}_p${period.id}`;
    const record = allAttendance.find(r => r.id === key);
    const records = record?.records || {};

    const rows = [
      [`${date} ${period.name} (${period.time}) 출결 현황`],
      [],
      ["이름", "학년", "출결 상태"],
    ];

    students.forEach(s => {
      const status = records[s.uid] || "미체크";
      const statusLabel = status === "present" ? "출석" : status === "absent" ? "결석" : status === "late" ? "지각" : "미체크";
      rows.push([s.displayName, s.grade || "", statusLabel]);
    });

    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = [{ wch: 14 }, { wch: 10 }, { wch: 12 }];
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }];
    XLSX.utils.book_append_sheet(wb, ws, period.name);
  });

  const fileName = `출결현황_${date}.xlsx`;
  XLSX.writeFile(wb, fileName);
}