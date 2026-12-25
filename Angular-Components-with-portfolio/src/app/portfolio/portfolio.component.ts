import { Component } from '@angular/core';
import { EducationComponent } from '../education/education.component';
import { ProfileComponent } from '../profile/profile.component';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [ProfileComponent, EducationComponent],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.css',
})
export class PortfolioComponent {}
