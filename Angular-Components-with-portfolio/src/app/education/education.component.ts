import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

interface EducationEntry {
  level: string;
  schoolName: string;
  program?: string;
  address: string;
  year: string;
  badge?: string;
}

@Component({
  selector: 'app-education',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './education.component.html',
  styleUrl: './education.component.css',
})
export class EducationComponent {
  readonly subtitle = 'Bachelor of Science in Information Technology Student';

  readonly education: EducationEntry[] = [
    {
      level: 'Primary Level',
      schoolName: 'Alegre Elementary School',
      address: 'Alegre, Dulag, Leyte',
      year: '2012–2018',
    },
    {
      level: 'Junior High',
      schoolName: 'Cabacungan National High School',
      address: 'Cabacungan, Dulag, Leyte',
      year: '2018–2022',
    },
    {
      level: 'Senior High',
      schoolName: 'Cabacungan National Hih School',
      program: 'Accountancy Business Management (ABM)',
      address: 'Cabacungan, Dulag, Leyte',
      year: '2022–2024',
    },
    {
      level: 'Tertiary Level',
      schoolName: 'Eastern Visayas State University – Dulag Campus',
      program: 'Bachelor of Science in Information Technology',
      address: 'Dulag, Leyte',
      year: 'Present',
      badge: 'Currently Enrolled',
    },
  ];
}
