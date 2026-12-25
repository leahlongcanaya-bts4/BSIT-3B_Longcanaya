import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CartLine, CartLineDetail, Product, Transaction } from '../../models/pos.models';
import { AuthService } from '../../services/auth.service';
import { PosStoreService } from '../../services/pos-store.service';
import { PrintService } from '../../services/print.service';
import { ToastService } from '../../services/toast.service';
import { money } from '../../utils/format.util';
import { ReceiptComponent } from '../receipt/receipt.component';

@Component({
    selector: 'app-sell',
    standalone: true,
    imports: [FormsModule, ReceiptComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="pos-layout">
            <div class="card">
                <div class="card-header">
                    <div>
                        <div class="card-title">Products</div>
                        <div class="card-subtitle">Click a product to add it to the current sale.</div>
                    </div>
                </div>
                <div class="toolbar">
                    <input type="search" class="search" placeholder="Search product or SKU..."
                           [ngModel]="search()" (ngModelChange)="search.set($event)">
                    <select [ngModel]="category()" (ngModelChange)="category.set($event)">
                        <option value="all">All Categories</option>
                        @for (c of categories(); track c) {
                            <option [value]="c">{{ c }}</option>
                        }
                    </select>
                </div>
                @if (filteredProducts().length) {
                    <div class="product-grid">
                        @for (p of filteredProducts(); track p.id) {
                            <button type="button" class="product-tile" [disabled]="p.stock <= 0" (click)="addToCart(p)">
                                <div class="product-tile-name">{{ p.name }}</div>
                                <div class="product-tile-meta">{{ p.sku }} &middot; {{ p.category }}</div>
                                <div class="product-tile-meta">
                                    @if (p.stock <= 0) {
                                        <span class="text-danger">Out of stock</span>
                                    } @else {
                                        @if (cartQty(p.id) > 0) {
                                            <span class="text-success">{{ cartQty(p.id) }} in cart</span> &middot;
                                        }
                                        {{ p.stock }} left
                                    }
                                </div>
                                <div class="product-tile-price mono">{{ money(p.price) }}</div>
                            </button>
                        }
                    </div>
                } @else {
                    <div class="empty-state"><span class="empty-icon">🔍</span>No products found.</div>
                }
            </div>

            <div class="card cart-card">
                <div class="card-header">
                    <div>
                        <div class="card-title">Current Sale</div>
                        <div class="card-subtitle">Cashier: {{ auth.currentUser()?.name }}</div>
                    </div>
                    <span class="badge badge-neutral">{{ itemCount() }} item{{ itemCount() === 1 ? '' : 's' }}</span>
                </div>
                @if (lines().length) {
                    <div class="cart-items">
                        @for (l of lines(); track l.product.id) {
                            <div class="cart-item">
                                <div class="cart-item-info">
                                    <div class="cart-item-name">{{ l.product.name }}</div>
                                    <div class="cart-item-sub mono">{{ money(l.product.price) }} each &middot; {{ money(l.subtotal) }}</div>
                                </div>
                                <div class="qty-controls">
                                    <button type="button" class="qty-btn" aria-label="Decrease quantity" (click)="changeQty(l.product.id, -1)">−</button>
                                    <span class="qty-val mono">{{ l.qty }}</span>
                                    <button type="button" class="qty-btn" aria-label="Increase quantity" (click)="changeQty(l.product.id, 1)">+</button>
                                    <button type="button" class="icon-btn" aria-label="Remove item" style="font-size:15px;" (click)="remove(l.product.id)">&times;</button>
                                </div>
                            </div>
                        }
                    </div>
                } @else {
                    <div class="empty-state" style="padding:26px 10px;">
                        <span class="empty-icon">🛒</span>Your cart is empty.<br>Select products to begin a sale.
                    </div>
                }
                <div class="cart-totals">
                    <div class="total-row"><span>Subtotal</span><span class="mono">{{ money(total()) }}</span></div>
                    <div class="total-row grand"><span>Total</span><span class="mono">{{ money(total()) }}</span></div>
                    <button type="button" class="btn btn-primary btn-block" [disabled]="!lines().length" (click)="openPayment()">Proceed to Payment</button>
                    <button type="button" class="btn btn-secondary btn-block" style="margin-top:8px;" [disabled]="!lines().length" (click)="clearCart()">Clear Cart</button>
                </div>
            </div>
        </div>

        @if (showPayment()) {
            <div class="modal-backdrop" role="dialog" aria-modal="true" (click)="closePayment()">
                <div class="modal" (click)="$event.stopPropagation()">
                    <div class="modal-header">
                        <h3>Payment</h3>
                        <button type="button" class="modal-close" aria-label="Close" (click)="closePayment()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <div style="text-align:center;padding:8px 0 18px;">
                            <div class="kpi-label">Amount Due</div>
                            <div style="font-size:32px;font-weight:800;color:var(--primary);" class="mono">{{ money(total()) }}</div>
                        </div>
                        <div class="form-group">
                            <label for="cash-input">Cash Tendered (₱)</label>
                            <input id="cash-input" type="number" min="0" step="0.01" placeholder="0.00" autocomplete="off"
                                   [ngModel]="cashInput()" (ngModelChange)="setCash($event)" (keyup.enter)="completeSale()">
                        </div>
                        <div class="quick-cash">
                            <button type="button" class="btn btn-secondary" (click)="setCash(total().toFixed(2))">Exact</button>
                            @for (amount of quickAmounts; track amount) {
                                <button type="button" class="btn btn-secondary" (click)="setCash(amount)">₱{{ amount }}</button>
                            }
                        </div>
                        <div class="change-box" [class.insufficient]="!canComplete()">
                            <span>{{ canComplete() ? 'Change' : 'Insufficient cash' }}</span>
                            <span class="mono">{{ money(canComplete() ? cash() - total() : 0) }}</span>
                        </div>
                        @if (paymentError()) {
                            <p class="form-error" style="margin-top:14px;">{{ paymentError() }}</p>
                        }
                        <div class="modal-footer" style="padding:18px 0 0;border:none;">
                            <button type="button" class="btn btn-secondary" (click)="closePayment()">Cancel</button>
                            <button type="button" class="btn btn-success" [disabled]="!canComplete()" (click)="completeSale()">Complete Sale</button>
                        </div>
                    </div>
                </div>
            </div>
        }

        @if (activeReceipt(); as tx) {
            <div class="modal-backdrop" role="dialog" aria-modal="true" (click)="closeReceipt()">
                <div class="modal" (click)="$event.stopPropagation()">
                    <div class="modal-header">
                        <h3>Receipt — {{ tx.receiptNo }}</h3>
                        <button type="button" class="modal-close" aria-label="Close" (click)="closeReceipt()">&times;</button>
                    </div>
                    <div class="modal-body"><app-receipt [tx]="tx" /></div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" (click)="closeReceipt()">Close</button>
                        <button type="button" class="btn btn-primary" (click)="print.printReceipt(tx)">Print Receipt</button>
                    </div>
                </div>
            </div>
        }
    `
})
export class SellComponent {
    readonly store = inject(PosStoreService);
    readonly auth = inject(AuthService);
    readonly toast = inject(ToastService);
    readonly print = inject(PrintService);

    readonly money = money;
    readonly quickAmounts = [50, 100, 200, 500, 1000];

    readonly search = signal('');
    readonly category = signal('all');
    readonly cart = signal<CartLine[]>([]);
    readonly showPayment = signal(false);
    readonly cashInput = signal('');
    readonly paymentError = signal('');
    readonly activeReceipt = signal<Transaction | null>(null);

    readonly categories = computed(() =>
        Array.from(new Set(this.store.data().products.map((p) => p.category))).sort()
    );

    readonly filteredProducts = computed(() => {
        const q = this.search().toLowerCase();
        const cat = this.category();
        return this.store.data().products
            .filter((p) =>
                (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
                (cat === 'all' || p.category === cat)
            )
            .sort((a, b) => a.name.localeCompare(b.name));
    });

    readonly lines = computed<CartLineDetail[]>(() =>
        this.cart().map((line) => {
            const product = this.store.data().products.find((p) => p.id === line.productId);
            return product ? { product, qty: line.qty, subtotal: Number((product.price * line.qty).toFixed(2)) } : null;
        }).filter((l): l is CartLineDetail => l !== null)
    );

    readonly total = computed(() => Number(this.lines().reduce((s, l) => s + l.subtotal, 0).toFixed(2)));
    readonly itemCount = computed(() => this.lines().reduce((s, l) => s + l.qty, 0));
    readonly cash = computed(() => Number(this.cashInput()));
    readonly canComplete = computed(() =>
        this.cashInput() !== '' && Number.isFinite(this.cash()) && this.cash() >= this.total() && this.lines().length > 0
    );

    cartQty(productId: string): number {
        return this.cart().find((c) => c.productId === productId)?.qty ?? 0;
    }

    addToCart(product: Product): void {
        if (this.cartQty(product.id) >= product.stock) {
            this.toast.show(`Only ${product.stock} in stock for ${product.name}.`, 'error');
            return;
        }
        this.cart.update((lines) => {
            const existing = lines.find((c) => c.productId === product.id);
            return existing
                ? lines.map((c) => c.productId === product.id ? { ...c, qty: c.qty + 1 } : c)
                : [...lines, { productId: product.id, qty: 1 }];
        });
    }

    changeQty(productId: string, delta: number): void {
        const product = this.store.data().products.find((p) => p.id === productId);
        const next = this.cartQty(productId) + delta;
        if (next <= 0) {
            this.remove(productId);
        } else if (product && next > product.stock) {
            this.toast.show(`Only ${product.stock} in stock for ${product.name}.`, 'error');
        } else {
            this.cart.update((lines) => lines.map((c) => c.productId === productId ? { ...c, qty: next } : c));
        }
    }

    remove(productId: string): void {
        this.cart.update((lines) => lines.filter((c) => c.productId !== productId));
    }

    clearCart(): void {
        this.cart.set([]);
    }

    openPayment(): void {
        this.paymentError.set('');
        this.cashInput.set('');
        this.showPayment.set(true);
    }

    closePayment(): void {
        this.showPayment.set(false);
        this.paymentError.set('');
    }

    setCash(value: string | number): void {
        this.cashInput.set(String(value));
        this.paymentError.set('');
    }

    completeSale(): void {
        if (!this.canComplete()) return;
        const user = this.auth.currentUser();
        if (!user) return;
        const tx = this.store.recordSale(this.lines(), this.cash(), user);
        if (!tx) {
            this.paymentError.set('Stock changed while the cart was open. Please review your cart and try again.');
            return;
        }
        this.closePayment();
        this.clearCart();
        this.activeReceipt.set(tx);
        this.toast.show('Sale recorded: ' + tx.receiptNo, 'success');
    }

    closeReceipt(): void {
        this.activeReceipt.set(null);
    }
}
