import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'attendance',
  },
  {
    path: 'attendance',
    loadComponent: () =>
      import('./features/attendance/attendance-page').then((m) => m.AttendancePage),
    title: 'Attendance | Attendance Monitoring System',
  },
  {
    path: 'students',
    loadComponent: () =>
      import('./features/students/students-page').then((m) => m.StudentsPage),
    title: 'Students | Attendance Monitoring System',
  },
  {
    path: 'reports',
    loadComponent: () =>
      import('./features/reports/reports-page').then((m) => m.ReportsPage),
    title: 'Reports | Attendance Monitoring System',
  },
  {
    path: '**',
    redirectTo: 'attendance',
  },
];
