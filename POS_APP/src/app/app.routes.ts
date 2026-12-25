import { inject } from '@angular/core';
import { CanActivateFn, Routes, Router } from '@angular/router';
import { authGuard, homeRoute, loginGuard, roleGuard } from './guards/auth.guard';
import { LoginComponent } from './components/login/login.component';
import { AppShellComponent } from './components/app-shell/app-shell.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { SellComponent } from './components/sell/sell.component';
import { InventoryComponent } from './components/inventory/inventory.component';
import { SalesComponent } from './components/sales/sales.component';
import { ReportsComponent } from './components/reports/reports.component';
import { UsersComponent } from './components/users/users.component';

const redirectHome: CanActivateFn = () => inject(Router).createUrlTree([homeRoute()]);

export const routes: Routes = [
    { path: 'login', component: LoginComponent, canActivate: [loginGuard] },
    {
        path: '',
        component: AppShellComponent,
        canActivate: [authGuard],
        children: [
            { path: '', canActivate: [redirectHome], children: [] },
            {
                path: 'dashboard', component: DashboardComponent, canActivate: [roleGuard('admin')],
                data: { title: 'Dashboard', subtitle: 'Store overview at a glance' }
            },
            {
                path: 'sell', component: SellComponent,
                data: { title: 'Sell (Point of Sale)', subtitle: 'Build a cart, accept cash, and print a receipt' }
            },
            {
                path: 'inventory', component: InventoryComponent, canActivate: [roleGuard('admin')],
                data: { title: 'Product & Inventory', subtitle: 'Manage products, prices, and stock levels' }
            },
            {
                path: 'sales', component: SalesComponent, canActivate: [roleGuard('admin')],
                data: { title: 'Sales & Transactions', subtitle: 'Review receipts and manage recorded sales' }
            },
            {
                path: 'reports', component: ReportsComponent, canActivate: [roleGuard('admin')],
                data: { title: 'Reports', subtitle: 'Daily/weekly sales and top-selling items' }
            },
            {
                path: 'users', component: UsersComponent, canActivate: [roleGuard('admin')],
                data: { title: 'Users & Roles', subtitle: 'Admin and Cashier account management' }
            },
            { path: '**', redirectTo: 'sell' }
        ]
    },
    { path: '**', redirectTo: '' }
];
