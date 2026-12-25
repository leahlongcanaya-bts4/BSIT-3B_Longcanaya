import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Transaction } from '../../models/pos.models';
import { PosStoreService } from '../../services/pos-store.service';
import { PrintService } from '../../services/print.service';
import { ToastService } from '../../services/toast.service';
import { dateKey, formatDateTime, money, sumSales, totalUnits } from '../../utils/format.util';
import { ReceiptComponent } from '../receipt/receipt.component';

@Component({
    selector: 'app-sales',
    standalone: true,
    imports: [FormsModule, ReceiptComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="kpi-grid">
            <div class="kpi-card"><div class="kpi-label">Transactions Shown</div><div class="kpi-value">{{ filtered().length }}</div><div class="kpi-foot">Matching current filters</div></div>
            <div class="kpi-card"><div class="kpi-label">Gross Sales</div><div class="kpi-value text-success">{{ money(gross()) }}</div><div class="kpi-foot">Excludes voided receipts</div></div>
            <div class="kpi-card"><div class="kpi-label">Items Sold</div><div class="kpi-value">{{ units() }}</div><div class="kpi-foot">Units across completed sales</div></div>
            <div class="kpi-card"><div class="kpi-label">Average Sale</div><div class="kpi-value">{{ money(avg()) }}</div><div class="kpi-foot">Per completed transaction</div></div>
        </div>

        <div class="card">
            <div class="card-header">
                <div><div class="card-title">Sales &amp; Transactions</div><div class="card-subtitle">View receipts or void a completed sale (stock is restored).</div></div>
            </div>
            <div class="toolbar">
                <input type="search" class="search" placeholder="Search receipt # or cashier..."
                       [ngModel]="search()" (ngModelChange)="search.set($event)">
                <label class="text-muted" style="font-size:12px;">From</label>
                <input type="date" [ngModel]="from()" (ngModelChange)="from.set($event)">
                <label class="text-muted" style="font-size:12px;">To</label>
                <input type="date" [ngModel]="to()" (ngModelChange)="to.set($event)">
                @if (search() || from() || to()) {
                    <button type="button" class="btn btn-secondary btn-sm" (click)="clearFilters()">Clear Filters</button>
                }
            </div>
            <div class="table-wrap"><table>
                <thead><tr><th>Receipt No.</th><th>Date &amp; Time</th><th>Cashier</th><th class="text-right">Items</th>
                    <th class="text-right">Total</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
                <tbody>
                    @for (t of filtered(); track t.id) {
                        <tr>
                            <td class="mono">{{ t.receiptNo }}</td>
                            <td class="nowrap">{{ formatDateTime(t.date) }}</td>
                            <td>{{ t.cashierName }}</td>
                            <td class="text-right mono">{{ itemCount(t) }}</td>
                            <td class="text-right mono">{{ money(t.total) }}</td>
                            <td>
                                @if (t.status === 'voided') { <span class="badge badge-danger">Voided</span> }
                                @else { <span class="badge badge-success">Completed</span> }
                            </td>
                            <td class="text-right nowrap">
                                <button type="button" class="btn btn-secondary btn-sm" (click)="activeReceipt.set(t)">Receipt</button>
                                @if (t.status === 'completed') {
                                    <button type="button" class="btn btn-danger btn-sm" (click)="voidTx(t)">Void</button>
                                }
                            </td>
                        </tr>
                    } @empty {
                        <tr><td colspan="7" class="empty-state"><span class="empty-icon">🧾</span>No transactions match your filters.</td></tr>
                    }
                </tbody>
            </table></div>
        </div>

        @if (activeReceipt(); as tx) {
            <div class="modal-backdrop" role="dialog" aria-modal="true" (click)="activeReceipt.set(null)">
                <div class="modal" (click)="$event.stopPropagation()">
                    <div class="modal-header">
                        <h3>Receipt — {{ tx.receiptNo }}</h3>
                        <button type="button" class="modal-close" aria-label="Close" (click)="activeReceipt.set(null)">&times;</button>
                    </div>
                    <div class="modal-body"><app-receipt [tx]="tx" /></div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" (click)="activeReceipt.set(null)">Close</button>
                        <button type="button" class="btn btn-primary" (click)="print.printReceipt(tx)">Print Receipt</button>
                    </div>
                </div>
            </div>
        }
    `
})
export class SalesComponent {
    readonly store = inject(PosStoreService);
    readonly toast = inject(ToastService);
    readonly print = inject(PrintService);
    readonly money = money;
    readonly formatDateTime = formatDateTime;

    readonly search = signal('');
    readonly from = signal('');
    readonly to = signal('');
    readonly activeReceipt = signal<Transaction | null>(null);

    readonly filtered = computed(() => {
        const q = this.search().toLowerCase();
        const from = this.from();
        const to = this.to();
        return this.store.data().transactions.filter((t) => {
            const key = dateKey(t.date);
            return (!from || key >= from) && (!to || key <= to) &&
                (!q || t.receiptNo.toLowerCase().includes(q) || t.cashierName.toLowerCase().includes(q));
        });
    });
    readonly completed = computed(() => this.filtered().filter((t) => t.status === 'completed'));
    readonly gross = computed(() => sumSales(this.completed()));
    readonly units = computed(() => totalUnits(this.completed()));
    readonly avg = computed(() => this.completed().length ? this.gross() / this.completed().length : 0);

    itemCount(tx: Transaction): number {
        return tx.items.reduce((s, it) => s + it.qty, 0);
    }

    clearFilters(): void {
        this.search.set('');
        this.from.set('');
        this.to.set('');
    }

    voidTx(tx: Transaction): void {
        if (!confirm(`Void receipt ${tx.receiptNo}?\nThe items will be returned to stock and the sale excluded from reports.`)) return;
        this.store.voidTransaction(tx.id);
        this.toast.show(`Receipt ${tx.receiptNo} voided; stock restored.`, 'success');
    }
}
