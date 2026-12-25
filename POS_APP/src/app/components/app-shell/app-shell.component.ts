import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Role } from '../../models/pos.models';
import { AuthService } from '../../services/auth.service';
import { PosStoreService } from '../../services/pos-store.service';
import { dateKey, formatDate } from '../../utils/format.util';

interface NavItem {
    path: string;
    title: string;
    icon: string;
    roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
    { path: '/dashboard', title: 'Dashboard', icon: '🏠', roles: ['admin'] },
    { path: '/sell', title: 'Sell (Point of Sale)', icon: '🛒', roles: ['admin', 'cashier'] },
    { path: '/inventory', title: 'Product & Inventory', icon: '📦', roles: ['admin'] },
    { path: '/sales', title: 'Sales & Transactions', icon: '🧾', roles: ['admin'] },
    { path: '/reports', title: 'Reports', icon: '📊', roles: ['admin'] },
    { path: '/users', title: 'Users & Roles', icon: '👤', roles: ['admin'] }
];

@Component({
    selector: 'app-shell',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="app-shell">
            <aside id="sidebar" class="sidebar" [class.open]="menuOpen()">
                <div class="sidebar-brand">
                    <div class="brand-icon">POS</div>
                    <div><strong>POS App</strong><small>Store Management</small></div>
                </div>
                <nav class="sidebar-nav" aria-label="Main navigation">
                    @for (item of visibleItems(); track item.path) {
                        <a class="nav-item" [routerLink]="item.path" routerLinkActive="active"
                           (click)="menuOpen.set(false)">
                            <span class="nav-icon">{{ item.icon }}</span>
                            <span>{{ item.title }}</span>
                            @if (item.path === '/inventory' && store.lowStockCount() > 0) {
                                <span class="badge badge-warning" style="margin-left:auto;">{{ store.lowStockCount() }}</span>
                            }
                        </a>
                    }
                </nav>
                <div class="sidebar-footer">
                    @if (user(); as u) {
                        <div class="sidebar-user">
                            <strong>{{ u.name }}</strong>
                            <small>&#64;{{ u.username }} &middot; {{ u.role }}</small>
                        </div>
                    }
                    <button type="button" class="btn btn-ghost btn-block" (click)="logout()">Sign Out</button>
                </div>
            </aside>

            <div class="app-main">
                <header class="topbar">
                    <button type="button" class="icon-btn menu-toggle" aria-label="Toggle menu" (click)="menuOpen.set(!menuOpen())">&#9776;</button>
                    <div>
                        <h2 id="page-title">{{ title() }}</h2>
                        <p id="page-subtitle" class="topbar-subtitle">{{ subtitle() }}</p>
                    </div>
                    <div class="topbar-right">
                        <span id="topbar-date" class="topbar-date">{{ today }}</span>
                        @if (user(); as u) {
                            <span id="topbar-role" class="role-badge"
                                  [class.role-admin]="u.role === 'admin'" [class.role-cashier]="u.role === 'cashier'">
                                {{ u.role }}
                            </span>
                        }
                    </div>
                </header>
                <main id="content" class="content"><router-outlet /></main>
            </div>
        </div>
    `
})
export class AppShellComponent {
    readonly auth = inject(AuthService);
    readonly store = inject(PosStoreService);
    private readonly router = inject(Router);

    readonly today = formatDate(dateKey());
    readonly menuOpen = signal(false);
    readonly title = signal('');
    readonly subtitle = signal('');

    readonly user = computed(() => this.auth.currentUser());
    readonly visibleItems = computed(() => {
        const role = this.user()?.role;
        return NAV_ITEMS.filter((item) => role && item.roles.includes(role));
    });

    constructor() {
        this.updateHeader();
        this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.updateHeader());
    }

    private updateHeader(): void {
        let child = this.router.routerState.root;
        while (child.firstChild) child = child.firstChild;
        if (!child.snapshot) return;
        const data = child.snapshot.data;
        this.title.set(String(data['title'] ?? ''));
        this.subtitle.set(String(data['subtitle'] ?? ''));
    }

    logout(): void {
        this.auth.logout();
        this.router.navigateByUrl('/login');
    }
}
