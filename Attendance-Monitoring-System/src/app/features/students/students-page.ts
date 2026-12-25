import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { formatDate } from '../../models/attendance.util';
import { AttendanceStore } from '../../services/attendance-store.service';

@Component({
  selector: 'app-students-page',
  templateUrl: './students-page.html',
  styleUrl: './students-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentsPage {
  readonly store = inject(AttendanceStore);
  readonly search = signal('');
  readonly name = signal('');
  readonly studentNo = signal('');
  readonly section = signal('BSIT 3A');
  readonly formError = signal<string | null>(null);
  readonly formSuccess = signal<string | null>(null);
  readonly formatDate = formatDate;

  readonly filtered = computed(() => {
    const q = this.search().trim().toLowerCase();
    const students = this.store.students();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.studentNo.toLowerCase().includes(q) ||
        s.section.toLowerCase().includes(q),
    );
  });

  onSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }
  onName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
    this.formError.set(null);
  }
  onStudentNo(event: Event): void {
    this.studentNo.set((event.target as HTMLInputElement).value);
    this.formError.set(null);
  }
  onSection(event: Event): void {
    this.section.set((event.target as HTMLInputElement).value);
  }

  addStudent(event: Event): void {
    event.preventDefault();
    this.formSuccess.set(null);
    const error = this.store.addStudent({
      name: this.name(),
      studentNo: this.studentNo(),
      section: this.section(),
    });
    if (error) {
      this.formError.set(error);
      return;
    }
    const addedName = this.name().trim();
    this.name.set('');
    this.studentNo.set('');
    this.formError.set(null);
    this.formSuccess.set(`${addedName} was added to the roster.`);
  }

  removeStudent(id: string, name: string): void {
    const confirmed = window.confirm(
      `Remove ${name} from the roster? Their attendance records will also be deleted.`,
    );
    if (!confirmed) return;
    this.store.removeStudent(id);
    this.formSuccess.set(`${name} was removed.`);
  }

  summaryFor(studentId: string) {
    return this.store.summaryForStudent(studentId);
  }
}
