import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Product } from '../../models/pos.models';
import { PosStoreService } from '../../services/pos-store.service';
import { ToastService } from '../../services/toast.service';
import { money } from '../../utils/format.util';

interface ProductForm {
    sku: string;
    name: string;
    category: string;
    price: number | string;
    stock: number | string;
    reorderLevel: number | string;
}

const emptyForm = (): ProductForm => ({ sku: '', name: '', category: '', price: '', stock: '', reorderLevel: 10 });

@Component({
    selector: 'app-inventory',
    standalone: true,
    imports: [FormsModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="kpi-grid">
            <div class="kpi-card"><div class="kpi-label">Products</div><div class="kpi-value">{{ products().length }}</div><div class="kpi-foot">Active catalog items</div></div>
            <div class="kpi-card">
                <div class="kpi-label">Low Stock</div>
                <div class="kpi-value" [class.text-warning]="store.lowStockCount() > 0" [class.text-success]="store.lowStockCount() === 0">
                    {{ store.lowStockCount() }}
                </div>
                <div class="kpi-foot">At or below reorder level</div>
            </div>
            <div class="kpi-card"><div class="kpi-label">Inventory Value</div><div class="kpi-value">{{ money(inventoryValue()) }}</div><div class="kpi-foot">Total retail value on hand</div></div>
            <div class="kpi-card"><div class="kpi-label">Categories</div><div class="kpi-value">{{ categories().length }}</div><div class="kpi-foot">Distinct product categories</div></div>
        </div>

        <div class="card">
            <div class="card-header">
                <div><div class="card-title">Product &amp; Inventory List</div><div class="card-subtitle">Manage item prices, stock quantities, and reorder levels.</div></div>
                <button type="button" class="btn btn-primary" (click)="openAdd()">+ Add Product</button>
            </div>
            <div class="toolbar">
                <input type="search" class="search" placeholder="Search by name or SKU..."
                       [ngModel]="search()" (ngModelChange)="search.set($event)">
                <select [ngModel]="category()" (ngModelChange)="category.set($event)">
                    <option value="all">All Categories</option>
                    @for (c of categories(); track c) { <option [value]="c">{{ c }}</option> }
                </select>
                <select [ngModel]="stockFilter()" (ngModelChange)="stockFilter.set($event)">
                    <option value="all">All Stock Levels</option>
                    <option value="low">Low Stock Only</option>
                    <option value="out">Out of Stock</option>
                </select>
            </div>
            <div class="table-wrap"><table>
                <thead><tr><th>SKU</th><th>Product</th><th>Category</th><th class="text-right">Price</th>
                    <th class="text-right">Stock</th><th>Status</th><th class="text-right">Actions</th></tr></thead>
                <tbody>
                    @for (p of filtered(); track p.id) {
                        <tr>
                            <td class="mono">{{ p.sku }}</td>
                            <td><strong>{{ p.name }}</strong></td>
                            <td>{{ p.category }}</td>
                            <td class="text-right mono">{{ money(p.price) }}</td>
                            <td class="text-right mono"><strong>{{ p.stock }}</strong></td>
                            <td>
                                @if (p.stock === 0) { <span class="badge badge-danger">Out of stock</span> }
                                @else if (p.stock <= p.reorderLevel) { <span class="badge badge-warning">Low stock</span> }
                                @else { <span class="badge badge-success">In stock</span> }
                            </td>
                            <td class="text-right nowrap">
                                <button type="button" class="btn btn-secondary btn-sm" (click)="openEdit(p)">Edit</button>
                                <button type="button" class="btn btn-danger btn-sm" (click)="remove(p)">Delete</button>
                            </td>
                        </tr>
                    } @empty {
                        <tr><td colspan="7" class="empty-state"><span class="empty-icon">📦</span>No products match your filters.</td></tr>
                    }
                </tbody>
            </table></div>
        </div>

        @if (showForm()) {
            <div class="modal-backdrop" role="dialog" aria-modal="true" (click)="closeForm()">
                <div class="modal" (click)="$event.stopPropagation()">
                    <div class="modal-header">
                        <h3>{{ editing() ? 'Edit Product' : 'Add New Product' }}</h3>
                        <button type="button" class="modal-close" aria-label="Close" (click)="closeForm()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form (ngSubmit)="saveForm()">
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="p-sku">SKU / Code</label>
                                    <input id="p-sku" required [ngModel]="form().sku" (ngModelChange)="setField('sku', $event)" placeholder="e.g. DRK-001">
                                </div>
                                <div class="form-group">
                                    <label for="p-category">Category</label>
                                    <input id="p-category" required list="category-options" [ngModel]="form().category" (ngModelChange)="setField('category', $event)" placeholder="e.g. Beverages">
                                    <datalist id="category-options">
                                        @for (c of categories(); track c) { <option [value]="c"></option> }
                                    </datalist>
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="p-name">Product Name</label>
                                <input id="p-name" required [ngModel]="form().name" (ngModelChange)="setField('name', $event)" placeholder="Product name">
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="p-price">Price (₱)</label>
                                    <input id="p-price" type="number" step="0.01" min="0" required [ngModel]="form().price" (ngModelChange)="setField('price', $event)">
                                </div>
                                <div class="form-group">
                                    <label for="p-stock">Stock Quantity</label>
                                    <input id="p-stock" type="number" step="1" min="0" required [ngModel]="form().stock" (ngModelChange)="setField('stock', $event)">
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="p-reorder">Reorder Level</label>
                                <input id="p-reorder" type="number" step="1" min="0" required [ngModel]="form().reorderLevel" (ngModelChange)="setField('reorderLevel', $event)">
                                <p class="form-hint">Items at or below this quantity are flagged as low stock.</p>
                            </div>
                            @if (formError()) { <p class="form-error">{{ formError() }}</p> }
                            <div class="modal-footer" style="padding:16px 0 0;border:none;">
                                <button type="button" class="btn btn-secondary" (click)="closeForm()">Cancel</button>
                                <button type="submit" class="btn btn-primary">{{ editing() ? 'Save Changes' : 'Add Product' }}</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        }
    `
})
export class InventoryComponent {
    readonly store = inject(PosStoreService);
    readonly toast = inject(ToastService);
    readonly money = money;

    readonly search = signal('');
    readonly category = signal('all');
    readonly stockFilter = signal('all');
    readonly showForm = signal(false);
    readonly editing = signal<Product | null>(null);
    readonly form = signal<ProductForm>(emptyForm());
    readonly formError = signal('');

    readonly products = computed(() => this.store.data().products.slice().sort((a, b) => a.name.localeCompare(b.name)));
    readonly categories = computed(() => Array.from(new Set(this.products().map((p) => p.category))).sort());
    readonly inventoryValue = computed(() => this.products().reduce((s, p) => s + p.price * p.stock, 0));

    readonly filtered = computed(() => {
        const q = this.search().toLowerCase();
        const cat = this.category();
        const stock = this.stockFilter();
        return this.products().filter((p) =>
            (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
            (cat === 'all' || p.category === cat) &&
            (stock === 'all' || (stock === 'low' && p.stock <= p.reorderLevel) || (stock === 'out' && p.stock === 0))
        );
    });

    setField<K extends keyof ProductForm>(key: K, value: ProductForm[K]): void {
        this.form.update((f) => ({ ...f, [key]: value }));
    }

    openAdd(): void {
        this.editing.set(null);
        this.form.set(emptyForm());
        this.formError.set('');
        this.showForm.set(true);
    }

    openEdit(p: Product): void {
        this.editing.set(p);
        this.form.set({ sku: p.sku, name: p.name, category: p.category, price: p.price, stock: p.stock, reorderLevel: p.reorderLevel });
        this.formError.set('');
        this.showForm.set(true);
    }

    closeForm(): void {
        this.showForm.set(false);
    }

    saveForm(): void {
        const f = this.form();
        const sku = String(f.sku).trim().toUpperCase();
        const name = String(f.name).trim();
        const cat = String(f.category).trim();
        const price = Number(f.price);
        const stock = Number(f.stock);
        const reorder = Number(f.reorderLevel);

        if (!sku || !name || !cat) {
            this.formError.set('SKU, name, and category are required.');
            return;
        }
        if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0 ||
            !Number.isInteger(reorder) || reorder < 0) {
            this.formError.set('Enter valid non-negative numbers for price, stock, and reorder level.');
            return;
        }

        const data: Omit<Product, 'id'> = { sku, name, category: cat, price: Number(price.toFixed(2)), stock, reorderLevel: reorder };
        const editing = this.editing();
        const result = editing ? this.store.updateProduct(editing.id, data) : this.store.addProduct(data);
        if (!result.ok) {
            this.formError.set(result.message ?? 'Could not save product.');
            return;
        }
        this.toast.show(editing ? 'Product updated.' : 'Product added.', 'success');
        this.closeForm();
    }

    remove(p: Product): void {
        if (!confirm(`Delete "${p.name}" from the product list?\nPast receipts will keep their item details.`)) return;
        this.store.deleteProduct(p.id);
        this.toast.show('Product deleted.', 'success');
    }
}
