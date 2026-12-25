import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-demo',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './demo.component.html',
  styleUrl: './demo.component.css',
})
export class DemoComponent {
  title = signal('Angular Framework Demo');
  studentName = signal('Leah D. Longcanaya');
  newSkill = signal('');
  skills = signal<string[]>(['TypeScript', 'HTML', 'CSS']);

  onNameInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.studentName.set(value);
  }

  onSkillInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.newSkill.set(value);
  }

  addSkill(): void {
    const skill = this.newSkill().trim();
    if (!skill) {
      return;
    }

    this.skills.update((current) => [...current, skill]);
    this.newSkill.set('');
  }

  removeSkill(index: number): void {
    this.skills.update((current) => current.filter((_, i) => i !== index));
  }
}
