import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatDate, todayIso } from '../../models/attendance.util';
import { AttendanceStore } from '../../services/attendance-store.service';

@Component({
  selector: 'app-reports-page',
  templateUrl: './reports-page.html',
  styleUrl: './reports-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPage {
  readonly store = inject(AttendanceStore);
  readonly formatDate = formatDate;

  // Default to the start of the current month through today.
  readonly from = signal(todayIso().slice(0, 8) + '01');
  readonly to = signal(todayIso());
  readonly sectionFilter = signal('all');

  readonly sections = computed(() => {
    const set = new Set(this.store.students().map((s) => s.section).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b));
  });

  readonly filteredStudents = computed(() => {
    const section = this.sectionFilter();
    return section === 'all'
      ? this.store.students()
      : this.store.students().filter((s) => s.section === section);
  });

  readonly studentSummaries = computed(() =>
    this.store.filteredSummaries({
      from: this.from() || undefined,
      to: this.to() || undefined,
      section: this.sectionFilter() === 'all' ? undefined : this.sectionFilter(),
    }),
  );

  readonly dailySummaries = computed(() =>
    this.store.filteredDailySummaries(this.from() || undefined, this.to() || undefined),
  );

  readonly overall = computed(() => {
    const rows = this.studentSummaries();
    const present = rows.reduce((n, r) => n + r.present, 0);
    const late = rows.reduce((n, r) => n + r.late, 0);
    const absent = rows.reduce((n, r) => n + r.absent, 0);
    const excused = rows.reduce((n, r) => n + r.excused, 0);
    const marked = present + late + absent + excused;
    const attended = present + late;
    return {
      students: rows.length,
      present,
      late,
      absent,
      excused,
      marked,
      rate: marked > 0 ? Math.round((attended / marked) * 100) : 0,
    };
  });

  readonly periodLabel = computed(() => {
    const from = this.from();
    const to = this.to();
    if (from && to) return `${formatDate(from)} – ${formatDate(to)}`;
    if (from) return `From ${formatDate(from)}`;
    if (to) return `Until ${formatDate(to)}`;
    return 'All dates';
  });

  onFrom(event: Event): void {
    this.from.set((event.target as HTMLInputElement).value);
  }
  onTo(event: Event): void {
    this.to.set((event.target as HTMLInputElement).value);
  }
  onSection(event: Event): void {
    this.sectionFilter.set((event.target as HTMLSelectElement).value);
  }

  printReport(): void {
    window.print();
  }

  resetRange(): void {
    this.from.set(todayIso().slice(0, 8) + '01');
    this.to.set(todayIso());
    this.sectionFilter.set('all');
  }
}
