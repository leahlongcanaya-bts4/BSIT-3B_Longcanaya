import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  ATTENDANCE_STATUSES,
  AttendanceRecord,
  AttendanceStatus,
  DailySummary,
  StatusCounts,
  Student,
  StudentSummary,
} from '../models/attendance.model';
import {
  computeStatusCounts,
  summarizeByDate,
  summarizeByStudent,
  todayIso,
} from '../models/attendance.util';

const API = '/api';

function recordId(date: string, studentId: string): string {
  return `${date}_${studentId}`;
}

/**
 * Event-driven, signal-based state container for the Attendance Monitoring System.
 * UI actions update signals immediately and persist changes through the REST API
 * (JSON Server) so the data can also be inspected/modified via Postman.
 */
@Injectable({ providedIn: 'root' })
export class AttendanceStore {
  private readonly http = inject(HttpClient);

  readonly students = signal<Student[]>([]);
  readonly records = signal<AttendanceRecord[]>([]);
  readonly selectedDate = signal<string>(todayIso());
  readonly loading = signal<boolean>(true);
  readonly error = signal<string | null>(null);

  readonly todayCounts = computed<StatusCounts>(() =>
    computeStatusCounts(this.students().length, this.recordsForDate(this.selectedDate())),
  );

  readonly studentSummaries = computed<StudentSummary[]>(() =>
    summarizeByStudent(this.students(), this.records()),
  );

  readonly dailySummaries = computed<DailySummary[]>(() =>
    summarizeByDate(this.records(), this.students().length),
  );

  readonly totalMarkedRecords = computed(() => this.records().length);

  constructor() {
    this.load();
  }

  /** Load all data from the API. */
  load(): void {
    this.loading.set(true);
    this.error.set(null);
    forkJoin({
      students: this.http.get<Student[]>(`${API}/students`).pipe(catchError(() => of(null))),
      records: this.http.get<AttendanceRecord[]>(`${API}/records`).pipe(catchError(() => of(null))),
    }).subscribe(({ students, records }) => {
      if (students === null || records === null) {
        this.error.set('Could not connect to the API. Make sure the backend is running (npm run start:api).');
        this.loading.set(false);
        return;
      }
      this.students.set([...students].sort((a, b) => a.name.localeCompare(b.name)));
      this.records.set(records);
      this.loading.set(false);
    });
  }

  statusFor(studentId: string, date = this.selectedDate()): AttendanceStatus | null {
    return (
      this.records().find((r) => r.studentId === studentId && r.date === date)?.status ?? null
    );
  }

  recordsForDate(date: string): AttendanceRecord[] {
    const ids = new Set(this.students().map((s) => s.id));
    return this.records().filter((r) => r.date === date && ids.has(r.studentId));
  }

  /** Toggle a status: clicking the active status clears the mark. */
  toggleStatus(studentId: string, status: AttendanceStatus, date = this.selectedDate()): void {
    const id = recordId(date, studentId);
    const existing = this.records().find((r) => r.id === id);

    if (existing && existing.status === status) {
      // Clear mark (optimistic)
      this.records.update((current) => current.filter((r) => r.id !== id));
      this.http.delete(`${API}/records/${encodeURIComponent(id)}`).subscribe({
        error: () => this.load(),
      });
      return;
    }

    if (existing) {
      // Update status
      const updated: AttendanceRecord = { ...existing, status };
      this.records.update((current) => current.map((r) => (r.id === id ? updated : r)));
      this.http.patch<AttendanceRecord>(`${API}/records/${encodeURIComponent(id)}`, { status }).subscribe({
        error: () => this.load(),
      });
      return;
    }

    // Create new record
    const record: AttendanceRecord = { id, date, studentId, status };
    this.records.update((current) => [...current, record]);
    this.http.post<AttendanceRecord>(`${API}/records`, record).subscribe({
      error: () => this.load(),
    });
  }

  markAllPresent(date = this.selectedDate()): void {
    const students = this.students();
    if (students.length === 0) return;

    const requests = students.map((student) => {
      const id = recordId(date, student.id);
      const existing = this.records().find((r) => r.id === id);
      const record: AttendanceRecord = { id, date, studentId: student.id, status: 'present' };
      // Optimistic local update
      this.records.update((current) => {
        const idx = current.findIndex((r) => r.id === id);
        if (idx >= 0) {
          const next = [...current];
          next[idx] = record;
          return next;
        }
        return [...current, record];
      });
      if (existing) {
        return this.http
          .patch<AttendanceRecord>(`${API}/records/${encodeURIComponent(id)}`, { status: 'present' })
          .pipe(catchError(() => of(null)));
      }
      return this.http.post<AttendanceRecord>(`${API}/records`, record).pipe(catchError(() => of(null)));
    });

    forkJoin(requests).subscribe({ error: () => this.load() });
  }

  clearDate(date = this.selectedDate()): void {
    const toDelete = this.records().filter((r) => r.date === date);
    if (toDelete.length === 0) return;
    // Optimistic
    this.records.update((current) => current.filter((r) => r.date !== date));
    forkJoin(
      toDelete.map((r) =>
        this.http.delete(`${API}/records/${encodeURIComponent(r.id)}`).pipe(catchError(() => of(null))),
      ),
    ).subscribe({ error: () => this.load() });
  }

  addStudent(input: { name: string; studentNo: string; section: string }): string | null {
    const name = input.name.trim();
    const studentNo = input.studentNo.trim();
    const section = input.section.trim() || 'Unassigned';
    if (!name || !studentNo) return 'Student name and ID number are required.';
    if (this.students().some((s) => s.studentNo.toLowerCase() === studentNo.toLowerCase())) {
      return `Student ID "${studentNo}" is already registered.`;
    }
    const student: Student = {
      id: (typeof crypto !== 'undefined' && crypto.randomUUID?.()) || `stu-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      studentNo,
      name,
      section,
      addedAt: todayIso(),
    };
    // Optimistic
    this.students.update((current) => [...current, student].sort((a, b) => a.name.localeCompare(b.name)));
    this.http.post<Student>(`${API}/students`, student).subscribe({
      error: () => this.load(),
    });
    return null;
  }

  removeStudent(studentId: string): void {
    const ownRecords = this.records().filter((r) => r.studentId === studentId);
    // Optimistic
    this.students.update((current) => current.filter((s) => s.id !== studentId));
    this.records.update((current) => current.filter((r) => r.studentId !== studentId));

    const deletes = [
      this.http.delete(`${API}/students/${encodeURIComponent(studentId)}`).pipe(catchError(() => of(null))),
      ...ownRecords.map((r) =>
        this.http.delete(`${API}/records/${encodeURIComponent(r.id)}`).pipe(catchError(() => of(null))),
      ),
    ];
    forkJoin(deletes).subscribe({ error: () => this.load() });
  }

  summaryForStudent(studentId: string): StudentSummary | undefined {
    return this.studentSummaries().find((s) => s.student.id === studentId);
  }

  filteredSummaries(options: { from?: string; to?: string; section?: string } = {}): StudentSummary[] {
    const { from, to, section } = options;
    const subset = this.records().filter((r) => (!from || r.date >= from) && (!to || r.date <= to));
    const students = section ? this.students().filter((s) => s.section === section) : this.students();
    return summarizeByStudent(students, subset);
  }

  filteredDailySummaries(from?: string, to?: string): DailySummary[] {
    const subset = this.records().filter((r) => (!from || r.date >= from) && (!to || r.date <= to));
    return summarizeByDate(subset, this.students().length);
  }

  get statuses(): readonly AttendanceStatus[] {
    return ATTENDANCE_STATUSES;
  }
}
