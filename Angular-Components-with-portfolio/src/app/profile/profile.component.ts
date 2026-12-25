import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class ProfileComponent {
  readonly name = 'Leah D. Longcanaya';
  readonly tagline = 'BSIT Student | Aspiring Developer | Tech Enthusiast';
  readonly photo = 'profile-photo.jpg';

  readonly contacts = [
    { icon: '📍', text: 'Zone 6, Brgy. Alegre, Dulag, Leyte', href: '' },
    { icon: '📧', text: 'leahdlongcanaya@gmail.com', href: 'mailto:leahdlongcanaya@gmail.com' },
    { icon: '📞', text: '09355075848', href: 'tel:09355075848' },
  ];

  readonly personalInfo = [
    { label: 'Date of Birth', value: 'June 10, 2005' },
    { label: 'Place of Birth', value: 'Palompon, Leyte' },
    { label: 'Religion', value: 'Roman Catholic' },
    { label: 'Languages Spoken', value: 'Waray-waray, Tagalog, English' },
    { label: 'Gender', value: 'Female' },
    { label: 'Height / Weight', value: '142 cm / 45 kg' },
    { label: 'Citizenship', value: 'Filipino' },
    { label: 'Civil Status', value: 'Single' },
  ];

  readonly familyInfo = [
    { label: "Father's Name", value: 'Leonardo Longcanaya Jr.' },
    { label: "Mother's Name", value: 'Marissa Longcanaya' },
  ];
}
