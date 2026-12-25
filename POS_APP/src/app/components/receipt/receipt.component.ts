import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Transaction } from '../../models/pos.models';
import { PrintService } from '../../services/print.service';
import { formatDateTime, money } from '../../utils/format.util';

@Component({
    selector: 'app-receipt',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="receipt">
            <div class="receipt-head">
                <strong>Longcanaya General Store</strong>
                <div>Official Receipt</div>
            </div>
            <div class="receipt-divider"></div>
            <div class="receipt-row"><span>Receipt No.</span><span class="mono">{{ tx().receiptNo }}</span></div>
            <div class="receipt-row"><span>Date</span><span>{{ formatDateTime(tx().date) }}</span></div>
            <div class="receipt-row"><span>Cashier</span><span>{{ tx().cashierName }}</span></div>
            <div class="receipt-divider"></div>
            @for (it of tx().items; track $index) {
                <div class="receipt-item">
                    <div>{{ it.name }}<small>{{ it.qty }} × {{ money(it.price) }}</small></div>
                    <span class="mono">{{ money(it.subtotal) }}</span>
                </div>
            }
            <div class="receipt-divider"></div>
            <div class="receipt-row"><span>Subtotal</span><span class="mono">{{ money(tx().subtotal) }}</span></div>
            <div class="receipt-row receipt-total"><span>TOTAL</span><span class="mono">{{ money(tx().total) }}</span></div>
            <div class="receipt-row"><span>Cash</span><span class="mono">{{ money(tx().cash) }}</span></div>
            <div class="receipt-row"><span>Change</span><span class="mono">{{ money(tx().change) }}</span></div>
            <div class="receipt-divider"></div>
            @if (tx().status === 'voided') {
                <div class="receipt-row text-danger"><strong>VOIDED</strong></div>
            }
            <div class="receipt-foot">Thank you for shopping!<br>Please come again.</div>
        </div>
    `
})
export class ReceiptComponent {
    private readonly print = inject(PrintService);
    readonly tx = input.required<Transaction>();

    readonly money = money;
    readonly formatDateTime = formatDateTime;

    printReceipt(): void {
        this.print.printReceipt(this.tx());
    }
}
