import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PrintService } from './services/print.service';
import { ToastService } from './services/toast.service';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <router-outlet />
        <div id="print-area" class="print-area" [innerHTML]="print.html()"></div>
        <div class="toast-root" aria-live="polite">
            @for (t of toast.toasts(); track t.id) {
                <div class="toast" [class.success]="t.type === 'success'" [class.error]="t.type === 'error'">
                    {{ t.message }}
                </div>
            }
        </div>
    `
})
export class AppComponent {
    readonly print = inject(PrintService);
    readonly toast = inject(ToastService);
}
