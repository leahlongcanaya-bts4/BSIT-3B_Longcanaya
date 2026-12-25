import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { AttendanceStatus } from '../../models/attendance.model';
import { formatDate, todayIso } from '../../models/attendance.util';
import { AttendanceStore } from '../../services/attendance-store.service';

type StatusFilter = 'all' | AttendanceStatus | 'unmarked';

@Component({
  selector: 'app-attendance-page',
  imports: [TitleCasePipe],
  templateUrl: './attendance-page.html',
  styleUrl: './attendance-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendancePage {
  readonly store = inject(AttendanceStore);
  readonly search = signal('');
  readonly statusFilter = signal<StatusFilter>('all');
  readonly formatDate = formatDate;
  readonly statuses = this.store.statuses;

  readonly visibleStudents = computed(() => {
    const query = this.search().trim().toLowerCase();
    const filter = this.statusFilter();
    const date = this.store.selectedDate();
    return this.store.students().filter((student) => {
      const matchesQuery =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.studentNo.toLowerCase().includes(query) ||
        student.section.toLowerCase().includes(query);
      const current = this.store.statusFor(student.id, date) ?? 'unmarked';
      return matchesQuery && (filter === 'all' || current === filter);
    });
  });

  onDateChange(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (value) this.store.selectedDate.set(value);
  }

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  onFilterChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value as StatusFilter);
  }

  toggle(studentId: string, status: AttendanceStatus): void {
    this.store.toggleStatus(studentId, status);
  }

  markAllPresent(): void {
    this.store.markAllPresent();
  }

  clearDate(): void {
    this.store.clearDate();
  }

  goToToday(): void {
    this.store.selectedDate.set(todayIso());
  }
}
