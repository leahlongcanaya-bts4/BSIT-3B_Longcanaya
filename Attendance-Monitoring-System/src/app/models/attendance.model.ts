export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';

export const ATTENDANCE_STATUSES: readonly AttendanceStatus[] = [
  'present',
  'late',
  'absent',
  'excused',
];

export interface Student {
  id: string;
  studentNo: string;
  name: string;
  section: string;
  addedAt: string;
}

export interface AttendanceRecord {
  id: string; // `${date}_${studentId}`
  date: string; // YYYY-MM-DD
  studentId: string;
  status: AttendanceStatus;
}

export interface StatusCounts {
  present: number;
  late: number;
  absent: number;
  excused: number;
  unmarked: number;
  total: number;
  marked: number;
  rate: number;
}

export interface StudentSummary {
  student: Student;
  present: number;
  late: number;
  absent: number;
  excused: number;
  marked: number;
  rate: number;
}

export interface DailySummary {
  date: string;
  present: number;
  late: number;
  absent: number;
  excused: number;
  marked: number;
  rate: number;
}
