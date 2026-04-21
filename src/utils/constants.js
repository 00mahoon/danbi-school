export const DEFAULT_PERIODS = [
  { id: 1, name: "1교시", time: "09:00~10:30", hoursPerSession: 2 },
  { id: 2, name: "2교시", time: "10:40~12:30", hoursPerSession: 2 },
  { id: 3, name: "3교시", time: "13:30~15:20", hoursPerSession: 2 },
  { id: 4, name: "4교시", time: "18:00~20:00", hoursPerSession: 2 },
];

export const HOURLY_RATE = 500;

export const ROLES = {
  ADMIN: "admin",
  TEACHER: "teacher",
  STUDENT: "student",
};

export const ROLE_LABELS = {
  admin: "관리자",
  teacher: "교사",
  student: "학생",
};

export const STATUS_LABELS = {
  present: "출석",
  absent: "결석",
  late: "지각",
};

export const STATUS_BADGE_CLASS = {
  present: "badge-present",
  absent: "badge-absent",
  late: "badge-late",
};