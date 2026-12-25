import { DailySales, TopItem, Transaction } from '../models/pos.models';
import { escapeHtml, formatDate, formatDateTime, money, STORE_NAME } from './format.util';

export function receiptPrintHtml(tx: Transaction): string {
    const rows = tx.items.map((it) =>
        '<div class="receipt-item"><div>' + escapeHtml(it.name) +
        '<small>' + it.qty + ' × ' + money(it.price) + '</small></div>' +
        '<span class="mono">' + money(it.subtotal) + '</span></div>'
    ).join('');

    return '<div class="receipt">' +
        '<div class="receipt-head"><strong>' + escapeHtml(STORE_NAME) + '</strong>' +
        '<div>Official Receipt</div></div>' +
        '<div class="receipt-divider"></div>' +
        '<div class="receipt-row"><span>Receipt No.</span><span class="mono">' + escapeHtml(tx.receiptNo) + '</span></div>' +
        '<div class="receipt-row"><span>Date</span><span>' + formatDateTime(tx.date) + '</span></div>' +
        '<div class="receipt-row"><span>Cashier</span><span>' + escapeHtml(tx.cashierName) + '</span></div>' +
        '<div class="receipt-divider"></div>' + rows +
        '<div class="receipt-divider"></div>' +
        '<div class="receipt-row"><span>Subtotal</span><span class="mono">' + money(tx.subtotal) + '</span></div>' +
        '<div class="receipt-row receipt-total"><span>TOTAL</span><span class="mono">' + money(tx.total) + '</span></div>' +
        '<div class="receipt-row"><span>Cash</span><span class="mono">' + money(tx.cash) + '</span></div>' +
        '<div class="receipt-row"><span>Change</span><span class="mono">' + money(tx.change) + '</span></div>' +
        '<div class="receipt-divider"></div>' +
        (tx.status === 'voided' ? '<div class="receipt-row text-danger"><strong>VOIDED</strong></div>' : '') +
        '<div class="receipt-foot">Thank you for shopping!<br>Please come again.</div>' +
    '</div>';
}

export function reportPrintHtml(range: { from: string; to: string }, list: Transaction[], daily: DailySales[], tops: TopItem[]): string {
    const gross = Number(list.reduce((s, t) => s + t.total, 0).toFixed(2));
    return '<div style="font-family:Arial,sans-serif;font-size:12px;">' +
        '<h2 style="margin-bottom:2px;">' + escapeHtml(STORE_NAME) + '</h2>' +
        '<div style="color:#64748b;margin-bottom:14px;">Sales Report · ' + formatDate(range.from) +
        (range.from === range.to ? '' : ' to ' + formatDate(range.to)) + '</div>' +
        '<p><strong>Gross Sales:</strong> ' + money(gross) +
        ' &nbsp;|&nbsp; <strong>Transactions:</strong> ' + list.length +
        ' &nbsp;|&nbsp; <strong>Average Sale:</strong> ' + money(list.length ? gross / list.length : 0) + '</p>' +
        '<h3>Daily Sales</h3><table style="width:100%;border-collapse:collapse;">' +
        '<thead><tr><th style="text-align:left;border-bottom:1px solid #000;">Date</th>' +
        '<th style="text-align:right;border-bottom:1px solid #000;">Transactions</th>' +
        '<th style="text-align:right;border-bottom:1px solid #000;">Items Sold</th>' +
        '<th style="text-align:right;border-bottom:1px solid #000;">Sales</th></tr></thead><tbody>' +
        daily.map((d) => '<tr><td>' + formatDate(d.key) + '</td><td style="text-align:right;">' + d.count +
            '</td><td style="text-align:right;">' + d.qty + '</td><td style="text-align:right;">' + money(d.total) + '</td></tr>').join('') +
        '</tbody></table>' +
        '<h3 style="margin-top:20px;">Top Selling Items</h3><table style="width:100%;border-collapse:collapse;">' +
        '<thead><tr><th style="text-align:left;border-bottom:1px solid #000;">Product</th>' +
        '<th style="text-align:right;border-bottom:1px solid #000;">Units</th>' +
        '<th style="text-align:right;border-bottom:1px solid #000;">Revenue</th></tr></thead><tbody>' +
        tops.map((it) => '<tr><td>' + escapeHtml(it.name) + '</td><td style="text-align:right;">' + it.qty +
            '</td><td style="text-align:right;">' + money(it.revenue) + '</td></tr>').join('') +
        '</tbody></table></div>';
}
