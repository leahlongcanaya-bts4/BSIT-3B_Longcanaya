export type Role = 'admin' | 'cashier';
export type TransactionStatus = 'completed' | 'voided';

export interface User {
    id: string;
    username: string;
    password: string;
    name: string;
    role: Role;
    active: boolean;
    createdAt: string;
}

export interface Product {
    id: string;
    sku: string;
    name: string;
    category: string;
    price: number;
    stock: number;
    reorderLevel: number;
}

export interface SaleItem {
    productId: string;
    sku: string;
    name: string;
    price: number;
    qty: number;
    subtotal: number;
}

export interface Transaction {
    id: string;
    receiptNo: string;
    date: string;
    cashierId: string;
    cashierName: string;
    items: SaleItem[];
    subtotal: number;
    discount: number;
    total: number;
    cash: number;
    change: number;
    status: TransactionStatus;
}

export interface PosData {
    users: User[];
    products: Product[];
    transactions: Transaction[];
}

export interface CartLine {
    productId: string;
    qty: number;
}

export interface CartLineDetail {
    product: Product;
    qty: number;
    subtotal: number;
}

export interface DailySales {
    key: string;
    count: number;
    qty: number;
    total: number;
}

export interface TopItem {
    name: string;
    sku: string;
    qty: number;
    revenue: number;
}
