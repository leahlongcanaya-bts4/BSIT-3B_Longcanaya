import { Component } from '@angular/core';
import { DemoComponent } from './demo/demo.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DemoComponent],
  template: `
    <main class="app-shell">
      <app-demo></app-demo>
    </main>
  `,
  styles: [
    `
      .app-shell {
        padding: 24px 16px 40px;
      }
    `,
  ],
})
export class AppComponent {}
