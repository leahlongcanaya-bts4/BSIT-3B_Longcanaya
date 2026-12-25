import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PosStoreService } from '../../services/pos-store.service';
import { PrintService } from '../../services/print.service';
import { buildDailySales, completedSales, dateKey, formatDate, money, sumSales, topItems, totalUnits } from '../../utils/format.util';

type Preset = 'today' | 'week' | 'custom';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [FormsModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <div class="card-header">
                <div><div class="card-title">Sales Reports</div><div class="card-subtitle">Daily and weekly performance, plus best-selling products.</div></div>
                <button type="button" class="btn btn-primary" (click)="printReport()">Print Report</button>
            </div>
            <div class="toolbar">
                <button type="button" class="btn btn-sm" [class.btn-primary]="preset() === 'today'" [class.btn-secondary]="preset() !== 'today'" (click)="selectPreset('today')">Today</button>
                <button type="button" class="btn btn-sm" [class.btn-primary]="preset() === 'week'" [class.btn-secondary]="preset() !== 'week'" (click)="selectPreset('week')">Last 7 Days</button>
                <button type="button" class="btn btn-sm" [class.btn-primary]="preset() === 'custom'" [class.btn-secondary]="preset() !== 'custom'" (click)="selectPreset('custom')">Custom</button>
                @if (preset() === 'custom') {
                    <input type="date" [ngModel]="from()" (ngModelChange)="from.set($event)">
                    <input type="date" [ngModel]="to()" (ngModelChange)="to.set($event)">
                }
                <span class="text-muted" style="margin-left:auto;font-size:12px;">
                    {{ formatDate(range().from) }}{{ range().from === range().to ? '' : ' — ' + formatDate(range().to) }}
                </span>
            </div>
            <div class="kpi-grid" style="margin-bottom:0;">
                <div class="kpi-card"><div class="kpi-label">Gross Sales</div><div class="kpi-value text-success">{{ money(gross()) }}</div><div class="kpi-foot">Completed sales only</div></div>
                <div class="kpi-card"><div class="kpi-label">Transactions</div><div class="kpi-value">{{ list().length }}</div><div class="kpi-foot">Receipts in period</div></div>
                <div class="kpi-card"><div class="kpi-label">Average Sale</div><div class="kpi-value">{{ money(avg()) }}</div><div class="kpi-foot">Per transaction</div></div>
                <div class="kpi-card"><div class="kpi-label">Units Sold</div><div class="kpi-value">{{ units() }}</div><div class="kpi-foot">Items sold in period</div></div>
            </div>
        </div>

        <div class="card">
            <div class="card-header"><div class="card-title">Daily Sales Breakdown</div></div>
            <div class="bar-chart">
                @for (d of daily(); track d.key) {
                    <div class="bar-col" [title]="formatDate(d.key) + ': ' + money(d.total)">
                        <div class="bar-val mono">{{ d.total > 0 ? money(d.total) : '—' }}</div>
                        <div class="bar-fill" [style.height.%]="barHeight(d.total)" [style.background]="d.total === 0 ? '#e2e8f0' : null"></div>
                        <div class="bar-label">{{ shortDate(d.key) }}</div>
                    </div>
                }
            </div>
            <div class="table-wrap" style="margin-top:18px;"><table>
                <thead><tr><th>Date</th><th class="text-right">Transactions</th><th class="text-right">Items Sold</th><th class="text-right">Sales</th></tr></thead>
                <tbody>
                    @for (d of daily(); track d.key) {
                        <tr>
                            <td>{{ formatDate(d.key) }}</td>
                            <td class="text-right mono">{{ d.count }}</td>
                            <td class="text-right mono">{{ d.qty }}</td>
                            <td class="text-right mono"><strong>{{ money(d.total) }}</strong></td>
                        </tr>
                    }
                </tbody>
            </table></div>
        </div>

        <div class="card">
            <div class="card-header">
                <div><div class="card-title">Top Selling Items</div><div class="card-subtitle">Ranked by quantity sold, then revenue.</div></div>
            </div>
            @if (tops().length) {
                <div class="table-wrap"><table>
                    <thead><tr><th>#</th><th>SKU</th><th>Product</th><th class="text-right">Units Sold</th><th class="text-right">Revenue</th></tr></thead>
                    <tbody>
                        @for (it of tops(); track it.sku; let i = $index) {
                            <tr>
                                <td class="text-muted">{{ i + 1 }}</td>
                                <td class="mono">{{ it.sku }}</td>
                                <td><strong>{{ it.name }}</strong></td>
                                <td class="text-right mono">{{ it.qty }}</td>
                                <td class="text-right mono">{{ money(it.revenue) }}</td>
                            </tr>
                        }
                    </tbody>
                </table></div>
            } @else {
                <div class="empty-state"><span class="empty-icon">📊</span>No sales in this period.</div>
            }
        </div>
    `
})
export class ReportsComponent {
    readonly store = inject(PosStoreService);
    readonly print = inject(PrintService);
    readonly money = money;
    readonly formatDate = formatDate;

    readonly preset = signal<Preset>('today');
    readonly from = signal('');
    readonly to = signal('');

    readonly range = computed(() => {
        const today = dateKey();
        if (this.preset() === 'today') return { from: today, to: today };
        if (this.preset() === 'week') {
            const d = new Date(today + 'T00:00:00');
            d.setDate(d.getDate() - 6);
            return { from: dateKey(d), to: today };
        }
        return { from: this.from() || today, to: this.to() || today };
    });

    readonly list = computed(() => completedSales(this.store.data().transactions, this.range().from, this.range().to));
    readonly daily = computed(() => buildDailySales(this.list(), this.range().from, this.range().to));
    readonly tops = computed(() => topItems(this.list(), 10));
    readonly gross = computed(() => sumSales(this.list()));
    readonly avg = computed(() => this.list().length ? this.gross() / this.list().length : 0);
    readonly units = computed(() => totalUnits(this.list()));
    readonly maxDaily = computed(() => Math.max(...this.daily().map((d) => d.total), 1));

    selectPreset(preset: Preset): void {
        this.preset.set(preset);
        if (preset === 'custom' && !this.from()) {
            const d = new Date();
            d.setDate(d.getDate() - 6);
            this.from.set(dateKey(d));
            this.to.set(dateKey());
        }
    }

    barHeight(total: number): number {
        return total > 0 ? Math.max(6, Math.round(total / this.maxDaily() * 100)) : 3;
    }

    shortDate(key: string): string {
        return this.formatDate(key).replace(/, \d{4}$/, '');
    }

    printReport(): void {
        this.print.printReport(this.range(), this.list(), this.daily(), this.tops());
    }
}
