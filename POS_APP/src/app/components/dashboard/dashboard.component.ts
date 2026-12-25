import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PosStoreService } from '../../services/pos-store.service';
import { completedSales, dateKey, formatDateTime, money, sumSales } from '../../utils/format.util';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-label">Today's Sales</div>
                <div class="kpi-value text-success">{{ money(todayGross()) }}</div>
                <div class="kpi-foot">Gross revenue today</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Today's Transactions</div>
                <div class="kpi-value">{{ todaySales().length }}</div>
                <div class="kpi-foot">Completed sales</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Low Stock Items</div>
                <div class="kpi-value" [class.text-warning]="lowStock().length > 0" [class.text-success]="lowStock().length === 0">
                    {{ lowStock().length }}
                </div>
                <div class="kpi-foot">Need restocking</div>
            </div>
            <div class="kpi-card">
                <div class="kpi-label">Total Products</div>
                <div class="kpi-value">{{ store.data().products.length }}</div>
                <div class="kpi-foot">In the catalog</div>
            </div>
        </div>

        <div class="grid-2">
            <div class="card">
                <div class="card-header">
                    <div><div class="card-title">Recent Transactions</div><div class="card-subtitle">Latest recorded sales</div></div>
                    <a class="btn btn-secondary btn-sm" routerLink="/sales">View All</a>
                </div>
                @if (recent().length) {
                    <div class="table-wrap"><table>
                        <thead><tr><th>Receipt</th><th>Date</th><th>Cashier</th><th class="text-right">Total</th><th>Status</th></tr></thead>
                        <tbody>
                            @for (t of recent(); track t.id) {
                                <tr>
                                    <td class="mono">{{ t.receiptNo }}</td>
                                    <td class="nowrap">{{ formatDateTime(t.date) }}</td>
                                    <td>{{ t.cashierName }}</td>
                                    <td class="text-right mono">{{ money(t.total) }}</td>
                                    <td>
                                        @if (t.status === 'voided') {
                                            <span class="badge badge-danger">Voided</span>
                                        } @else {
                                            <span class="badge badge-success">Completed</span>
                                        }
                                    </td>
                                </tr>
                            }
                        </tbody>
                    </table></div>
                } @else {
                    <div class="empty-state">No transactions yet.</div>
                }
            </div>

            <div class="card">
                <div class="card-header">
                    <div><div class="card-title">Low Stock Alerts</div><div class="card-subtitle">Items at or below reorder level</div></div>
                    <a class="btn btn-secondary btn-sm" routerLink="/inventory">Inventory</a>
                </div>
                @if (lowStock().length) {
                    @for (p of lowStock(); track p.id) {
                        <div class="cart-item">
                            <div class="cart-item-info">
                                <div class="cart-item-name">{{ p.name }}</div>
                                <div class="cart-item-sub">{{ p.sku }} &middot; reorder at {{ p.reorderLevel }}</div>
                            </div>
                            <span class="badge badge-warning">{{ p.stock }} left</span>
                        </div>
                    }
                } @else {
                    <div class="empty-state"><span class="empty-icon">✅</span>All products are well stocked.</div>
                }
            </div>
        </div>
    `
})
export class DashboardComponent {
    readonly store = inject(PosStoreService);
    readonly money = money;
    readonly formatDateTime = formatDateTime;

    readonly todaySales = computed(() => completedSales(this.store.data().transactions, dateKey(), dateKey()));
    readonly todayGross = computed(() => sumSales(this.todaySales()));
    readonly recent = computed(() => this.store.data().transactions.slice(0, 6));
    readonly lowStock = computed(() =>
        this.store.data().products.filter((p) => p.stock <= p.reorderLevel).sort((a, b) => a.stock - b.stock)
    );
}
