import { DailySales, TopItem, Transaction } from '../models/pos.models';

export const STORE_NAME = 'Longcanaya General Store';

export function uid(prefix: string): string {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}

export function money(value: number): string {
    const n = Number(value) || 0;
    return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function escapeHtml(value: unknown): string {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function dateKey(date?: Date | string): string {
    const d = date ? new Date(date) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

export function formatDate(key: string): string {
    const d = new Date(key + 'T00:00:00');
    return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) +
        ' ' + d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
}

export function dateKeysInRange(from: string, to: string): string[] {
    const keys: string[] = [];
    const d = new Date(from + 'T00:00:00');
    const end = new Date(to + 'T00:00:00');
    let guard = 0;
    while (d <= end && guard++ < 366) {
        keys.push(dateKey(d));
        d.setDate(d.getDate() + 1);
    }
    return keys;
}

export function completedSales(transactions: Transaction[], from?: string, to?: string): Transaction[] {
    return transactions.filter((t) => {
        if (t.status !== 'completed') return false;
        const key = dateKey(t.date);
        return (!from || key >= from) && (!to || key <= to);
    });
}

export function sumSales(transactions: Transaction[]): number {
    return Number(transactions.reduce((s, t) => s + t.total, 0).toFixed(2));
}

export function totalUnits(transactions: Transaction[]): number {
    return transactions.reduce((s, t) => s + t.items.reduce((n, it) => n + it.qty, 0), 0);
}

export function topItems(transactions: Transaction[], limit = 10): TopItem[] {
    const map = new Map<string, TopItem>();
    for (const t of transactions) {
        for (const it of t.items) {
            const key = it.sku || it.name;
            const entry = map.get(key) ?? { name: it.name, sku: it.sku, qty: 0, revenue: 0 };
            entry.qty += it.qty;
            entry.revenue = Number((entry.revenue + it.subtotal).toFixed(2));
            map.set(key, entry);
        }
    }
    return Array.from(map.values())
        .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
        .slice(0, limit);
}

export function buildDailySales(transactions: Transaction[], from: string, to: string): DailySales[] {
    const keys = dateKeysInRange(from, to);
    const byDay = new Map<string, DailySales>(keys.map((k) => [k, { key: k, count: 0, qty: 0, total: 0 }]));
    for (const t of transactions) {
        const d = byDay.get(dateKey(t.date));
        if (!d) continue;
        d.count++;
        d.total = Number((d.total + t.total).toFixed(2));
        d.qty += t.items.reduce((s, it) => s + it.qty, 0);
    }
    return keys.map((k) => byDay.get(k)!);
}
