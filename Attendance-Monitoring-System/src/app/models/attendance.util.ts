import {
  AttendanceRecord,
  AttendanceStatus,
  DailySummary,
  StatusCounts,
  Student,
  StudentSummary,
} from './attendance.model';

export function todayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function computeStatusCounts(
  studentCount: number,
  records: AttendanceRecord[],
): StatusCounts {
  const counts = { present: 0, late: 0, absent: 0, excused: 0 };
  for (const record of records) {
    counts[record.status] += 1;
  }
  const marked = counts.present + counts.late + counts.absent + counts.excused;
  const attended = counts.present + counts.late;
  return {
    ...counts,
    unmarked: Math.max(0, studentCount - marked),
    total: studentCount,
    marked,
    rate: marked > 0 ? Math.round((attended / marked) * 100) : 0,
  };
}

export function summarizeByStudent(
  students: Student[],
  records: AttendanceRecord[],
): StudentSummary[] {
  return students.map((student) => {
    const own = records.filter((r) => r.studentId === student.id);
    const counts = computeStatusCounts(0, own);
    const marked = counts.present + counts.late + counts.absent + counts.excused;
    const attended = counts.present + counts.late;
    return {
      student,
      present: counts.present,
      late: counts.late,
      absent: counts.absent,
      excused: counts.excused,
      marked,
      rate: marked > 0 ? Math.round((attended / marked) * 100) : 0,
    };
  });
}

export function summarizeByDate(
  records: AttendanceRecord[],
  studentCount: number,
): DailySummary[] {
  const byDate = new Map<string, AttendanceRecord[]>();
  for (const record of records) {
    const list = byDate.get(record.date) ?? [];
    list.push(record);
    byDate.set(record.date, list);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, dayRecords]) => {
      const counts = computeStatusCounts(studentCount, dayRecords);
      return {
        date,
        present: counts.present,
        late: counts.late,
        absent: counts.absent,
        excused: counts.excused,
        marked:
          counts.present + counts.late + counts.absent + counts.excused,
        rate: counts.rate,
      };
    });
}

export function isAttending(status: AttendanceStatus): boolean {
  return status === 'present' || status === 'late';
}
