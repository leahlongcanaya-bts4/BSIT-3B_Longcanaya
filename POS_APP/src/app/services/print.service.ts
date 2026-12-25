import { Injectable, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { DailySales, TopItem, Transaction } from '../models/pos.models';
import { receiptPrintHtml, reportPrintHtml } from '../utils/print.util';

@Injectable({ providedIn: 'root' })
export class PrintService {
    readonly html = signal<SafeHtml | null>(null);

    constructor(private readonly sanitizer: DomSanitizer) {}

    printReceipt(tx: Transaction): void {
        this.print(receiptPrintHtml(tx));
    }

    printReport(range: { from: string; to: string }, list: Transaction[], daily: DailySales[], tops: TopItem[]): void {
        this.print(reportPrintHtml(range, list, daily, tops));
    }

    private print(markup: string): void {
        this.html.set(this.sanitizer.bypassSecurityTrustHtml(markup));
        setTimeout(() => window.print(), 0);
    }
}
