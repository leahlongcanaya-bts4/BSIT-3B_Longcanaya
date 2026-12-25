import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PosStoreService } from '../../services/pos-store.service';
import { homeRoute } from '../../guards/auth.guard';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [FormsModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="login-view">
            <div class="login-card">
                <div class="login-brand">
                    <div class="brand-icon">POS</div>
                    <div>
                        <h1>POS App</h1>
                        <p>Point of Sale &amp; Inventory System</p>
                    </div>
                </div>

                <form (ngSubmit)="submit()" autocomplete="off">
                    <div class="form-group">
                        <label for="login-username">Username</label>
                        <input id="login-username" name="username" type="text" placeholder="Enter username"
                               [ngModel]="username()" (ngModelChange)="username.set($event)" required autocomplete="username">
                    </div>
                    <div class="form-group">
                        <label for="login-password">Password</label>
                        <input id="login-password" name="password" type="password" placeholder="Enter password"
                               [ngModel]="password()" (ngModelChange)="password.set($event)" required autocomplete="current-password">
                    </div>
                    @if (error()) {
                        <p class="form-error" role="alert">{{ error() }}</p>
                    }
                    <button type="submit" class="btn btn-primary btn-block">Sign In</button>
                </form>

                <div class="demo-accounts">
                    <p class="demo-title">Demo Accounts</p>
                    @for (demo of demos; track demo.username) {
                        <button type="button" class="demo-account" (click)="useDemo(demo.username, demo.password)">
                            <span class="role-badge" [class.role-admin]="demo.role === 'admin'" [class.role-cashier]="demo.role === 'cashier'">
                                {{ demo.role }}
                            </span>
                            <span><strong>{{ demo.username }}</strong> / {{ demo.password }} — {{ demo.description }}</span>
                        </button>
                    }
                </div>
            </div>
        </div>
    `
})
export class LoginComponent {
    private readonly auth = inject(AuthService);
    private readonly store = inject(PosStoreService);
    private readonly router = inject(Router);

    readonly username = signal('');
    readonly password = signal('');
    readonly error = signal('');

    readonly demos = [
        { username: 'admin', password: 'admin123', role: 'admin', description: 'full access' },
        { username: 'cashier', password: 'cashier123', role: 'cashier', description: 'sell only' }
    ];

    useDemo(username: string, password: string): void {
        this.username.set(username);
        this.password.set(password);
        this.submit();
    }

    submit(): void {
        const result = this.auth.login(this.username(), this.password());
        if (!result.ok) {
            this.error.set(result.message ?? 'Login failed.');
            return;
        }
        this.error.set('');
        this.router.navigateByUrl(homeRoute(this.auth));
    }
}
