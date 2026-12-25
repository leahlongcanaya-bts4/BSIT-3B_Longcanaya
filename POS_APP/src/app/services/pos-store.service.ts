import { computed, Injectable, signal } from '@angular/core';
import { PosData, Product, Role, SaleItem, Transaction, User } from '../models/pos.models';
import { dateKey, uid } from '../utils/format.util';

const DB_KEY = 'pos_app_data_v1';

@Injectable({ providedIn: 'root' })
export class PosStoreService {
    readonly data = signal<PosData>(this.load());

    readonly lowStockCount = computed(() =>
        this.data().products.filter((p) => p.stock <= p.reorderLevel).length
    );

    private load(): PosData {
        try {
            const raw = localStorage.getItem(DB_KEY);
            if (raw) {
                const parsed = JSON.parse(raw) as PosData;
                if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.products) && Array.isArray(parsed.transactions)) {
                    return parsed;
                }
            }
        } catch (e) {
            console.warn('Could not read saved data, reseeding.', e);
        }
        const seed = buildSeedData();
        localStorage.setItem(DB_KEY, JSON.stringify(seed));
        return seed;
    }

    private commit(mutate: (draft: PosData) => void): void {
        this.data.update((current) => {
            const next: PosData = structuredClone(current);
            mutate(next);
            localStorage.setItem(DB_KEY, JSON.stringify(next));
            return next;
        });
    }

    // ---------- Products ----------
    addProduct(data: Omit<Product, 'id'>): { ok: boolean; message?: string } {
        const sku = data.sku.trim().toUpperCase();
        if (this.data().products.some((p) => p.sku.toUpperCase() === sku)) {
            return { ok: false, message: `SKU "${sku}" is already used by another product.` };
        }
        this.commit((d) => d.products.push({ ...data, sku, id: uid('prd') }));
        return { ok: true };
    }

    updateProduct(id: string, data: Omit<Product, 'id'>): { ok: boolean; message?: string } {
        const sku = data.sku.trim().toUpperCase();
        if (this.data().products.some((p) => p.sku.toUpperCase() === sku && p.id !== id)) {
            return { ok: false, message: `SKU "${sku}" is already used by another product.` };
        }
        this.commit((d) => {
            const p = d.products.find((x) => x.id === id);
            if (p) Object.assign(p, data, { sku });
        });
        return { ok: true };
    }

    deleteProduct(id: string): void {
        this.commit((d) => { d.products = d.products.filter((p) => p.id !== id); });
    }

    // ---------- Users ----------
    addUser(data: { name: string; username: string; password: string; role: Role }): { ok: boolean; message?: string } {
        const username = data.username.trim().toLowerCase();
        if (this.data().users.some((u) => u.username.toLowerCase() === username)) {
            return { ok: false, message: `Username "${username}" is already taken.` };
        }
        this.commit((d) => d.users.push({
            id: uid('usr'), name: data.name.trim(), username,
            password: data.password, role: data.role, active: true, createdAt: new Date().toISOString()
        }));
        return { ok: true };
    }

    updateUser(id: string, data: { name: string; username: string; role: Role }, actingUserId: string): { ok: boolean; message?: string } {
        const username = data.username.trim().toLowerCase();
        if (this.data().users.some((u) => u.username.toLowerCase() === username && u.id !== id)) {
            return { ok: false, message: `Username "${username}" is already taken.` };
        }
        if (id === actingUserId && data.role !== 'admin') {
            return { ok: false, message: 'You cannot remove your own Admin role.' };
        }
        this.commit((d) => {
            const u = d.users.find((x) => x.id === id);
            if (u) Object.assign(u, { name: data.name.trim(), username, role: data.role });
        });
        return { ok: true };
    }

    setPassword(id: string, password: string): void {
        this.commit((d) => {
            const u = d.users.find((x) => x.id === id);
            if (u) u.password = password;
        });
    }

    toggleUser(id: string, actingUserId: string): { ok: boolean; message?: string } {
        const user = this.data().users.find((u) => u.id === id);
        if (!user) return { ok: false, message: 'User not found.' };
        if (id === actingUserId) return { ok: false, message: 'You cannot deactivate your own account.' };
        if (user.active && user.role === 'admin' &&
            this.data().users.filter((u) => u.role === 'admin' && u.active).length <= 1) {
            return { ok: false, message: 'At least one active Admin account is required.' };
        }
        this.commit((d) => {
            const u = d.users.find((x) => x.id === id);
            if (u) u.active = !u.active;
        });
        return { ok: true };
    }

    deleteUser(id: string, actingUserId: string): { ok: boolean; message?: string } {
        if (id === actingUserId) return { ok: false, message: 'You cannot delete your own account.' };
        const user = this.data().users.find((u) => u.id === id);
        if (user?.role === 'admin' && this.data().users.filter((u) => u.role === 'admin').length <= 1) {
            return { ok: false, message: 'At least one Admin account is required.' };
        }
        this.commit((d) => { d.users = d.users.filter((u) => u.id !== id); });
        return { ok: true };
    }

    // ---------- Transactions ----------
    recordSale(lines: { product: Product; qty: number }[], cash: number, cashier: User): Transaction | null {
        if (!lines.length) return null;
        for (const line of lines) {
            const current = this.data().products.find((p) => p.id === line.product.id);
            if (!current || current.stock < line.qty) return null;
        }

        const items: SaleItem[] = lines.map((l) => ({
            productId: l.product.id, sku: l.product.sku, name: l.product.name,
            price: l.product.price, qty: l.qty, subtotal: Number((l.product.price * l.qty).toFixed(2))
        }));
        const total = Number(items.reduce((s, it) => s + it.subtotal, 0).toFixed(2));
        const now = new Date();
        const datePart = dateKey(now).replace(/-/g, '');

        let tx!: Transaction;
        this.commit((d) => {
            const prefix = 'RCP-' + datePart + '-';
            let max = 0;
            for (const t of d.transactions) {
                if (t.receiptNo.startsWith(prefix)) {
                    const n = parseInt(t.receiptNo.slice(prefix.length), 10);
                    if (!isNaN(n) && n > max) max = n;
                }
            }
            for (const l of lines) {
                const p = d.products.find((x) => x.id === l.product.id);
                if (p) p.stock -= l.qty;
            }
            tx = {
                id: uid('txn'),
                receiptNo: prefix + String(max + 1).padStart(4, '0'),
                date: now.toISOString(),
                cashierId: cashier.id,
                cashierName: cashier.name,
                items,
                subtotal: total,
                discount: 0,
                total,
                cash: Number(cash.toFixed(2)),
                change: Number((cash - total).toFixed(2)),
                status: 'completed'
            };
            d.transactions.unshift(tx);
        });
        return tx;
    }

    voidTransaction(id: string): void {
        this.commit((d) => {
            const tx = d.transactions.find((t) => t.id === id);
            if (!tx || tx.status === 'voided') return;
            tx.status = 'voided';
            for (const it of tx.items) {
                const p = d.products.find((x) => x.id === it.productId);
                if (p) p.stock += it.qty;
            }
        });
    }

    resetDemoData(): void {
        const seed = buildSeedData();
        localStorage.setItem(DB_KEY, JSON.stringify(seed));
        this.data.set(seed);
    }
}

function buildSeedData(): PosData {
    const now = new Date();
    const iso = (daysAgo: number, hour: number, minute: number): string =>
        new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0, 0).toISOString();

    const users: User[] = [
        { id: 'usr_admin', username: 'admin', password: 'admin123', name: 'Store Administrator', role: 'admin', active: true, createdAt: iso(30, 9, 0) },
        { id: 'usr_cashier', username: 'cashier', password: 'cashier123', name: 'Juan Dela Cruz', role: 'cashier', active: true, createdAt: iso(20, 9, 0) },
        { id: 'usr_cashier2', username: 'cashier2', password: 'cashier123', name: 'Maria Santos', role: 'cashier', active: true, createdAt: iso(10, 9, 0) }
    ];

    const products: Product[] = [
        { id: 'prd_001', sku: 'DRK-001', name: 'Bottled Water 500ml', category: 'Beverages', price: 15.00, stock: 48, reorderLevel: 12 },
        { id: 'prd_002', sku: 'DRK-002', name: 'Coca-Cola 330ml', category: 'Beverages', price: 25.00, stock: 32, reorderLevel: 10 },
        { id: 'prd_003', sku: 'DRK-003', name: 'Iced Tea 500ml', category: 'Beverages', price: 20.00, stock: 7, reorderLevel: 10 },
        { id: 'prd_004', sku: 'SNK-001', name: 'Chicharron 80g', category: 'Snacks', price: 35.00, stock: 22, reorderLevel: 8 },
        { id: 'prd_005', sku: 'SNK-002', name: 'Potato Chips 55g', category: 'Snacks', price: 28.00, stock: 5, reorderLevel: 10 },
        { id: 'prd_006', sku: 'SNK-003', name: 'Chocolate Bar', category: 'Snacks', price: 18.00, stock: 40, reorderLevel: 10 },
        { id: 'prd_007', sku: 'SNK-004', name: 'Biscuit Pack', category: 'Snacks', price: 12.00, stock: 55, reorderLevel: 15 },
        { id: 'prd_008', sku: 'NEC-001', name: 'Instant Coffee 3-in-1', category: 'Necessities', price: 10.00, stock: 64, reorderLevel: 15 },
        { id: 'prd_009', sku: 'NEC-002', name: 'Dishwashing Liquid 250ml', category: 'Necessities', price: 45.00, stock: 14, reorderLevel: 8 },
        { id: 'prd_010', sku: 'NEC-003', name: 'Bath Soap', category: 'Necessities', price: 22.00, stock: 9, reorderLevel: 10 },
        { id: 'prd_011', sku: 'STA-001', name: 'Ballpen (Blue)', category: 'Stationery', price: 15.00, stock: 36, reorderLevel: 10 },
        { id: 'prd_012', sku: 'STA-002', name: 'Notebook 80 Pages', category: 'Stationery', price: 32.00, stock: 18, reorderLevel: 8 }
    ];

    const patterns: [string, number][][] = [
        [['prd_001', 2], ['prd_004', 1], ['prd_008', 2]],
        [['prd_002', 3], ['prd_005', 2]],
        [['prd_003', 2], ['prd_006', 3], ['prd_007', 2]],
        [['prd_011', 4], ['prd_012', 1]],
        [['prd_001', 1], ['prd_002', 2], ['prd_004', 2], ['prd_006', 1]],
        [['prd_009', 1], ['prd_010', 2]],
        [['prd_001', 3], ['prd_003', 1], ['prd_005', 1], ['prd_008', 3]],
        [['prd_002', 1], ['prd_007', 3]]
    ];

    const transactions: Transaction[] = [];
    let seq = 1;
    for (let daysAgo = 6; daysAgo >= 0; daysAgo--) {
        const salesToday = daysAgo === 0 ? 3 : 2 + (daysAgo % 2);
        for (let s = 0; s < salesToday; s++) {
            const pattern = patterns[(daysAgo * 3 + s) % patterns.length];
            const items: SaleItem[] = pattern.map(([id, qty]) => {
                const p = products.find((x) => x.id === id)!;
                return { productId: p.id, sku: p.sku, name: p.name, price: p.price, qty, subtotal: Number((p.price * qty).toFixed(2)) };
            });
            const total = Number(items.reduce((sum, it) => sum + it.subtotal, 0).toFixed(2));
            const cash = Math.ceil(total / 50) * 50;
            const date = iso(daysAgo, 9 + s * 3, 15 + s * 10);
            const cashier = s % 2 === 0 ? users[1] : users[2];
            transactions.push({
                id: uid('txn'),
                receiptNo: 'RCP-' + dateKey(new Date(date)).replace(/-/g, '') + '-' + String(seq++).padStart(4, '0'),
                date,
                cashierId: cashier.id,
                cashierName: cashier.name,
                items,
                subtotal: total,
                discount: 0,
                total,
                cash,
                change: Number((cash - total).toFixed(2)),
                status: 'completed'
            });
        }
    }
    transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return { users, products, transactions };
}
