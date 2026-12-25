import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Role, User } from '../../models/pos.models';
import { AuthService } from '../../services/auth.service';
import { PosStoreService } from '../../services/pos-store.service';
import { ToastService } from '../../services/toast.service';
import { formatDate, dateKey } from '../../utils/format.util';

interface UserForm {
    name: string;
    username: string;
    role: Role;
    password: string;
}

const emptyForm = (): UserForm => ({ name: '', username: '', role: 'cashier', password: '' });

@Component({
    selector: 'app-users',
    standalone: true,
    imports: [FormsModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <div class="card-header">
                <div><div class="card-title">Users &amp; Roles</div><div class="card-subtitle">Admin has full access; Cashier can only process sales.</div></div>
                <button type="button" class="btn btn-primary" (click)="openAdd()">+ Add User</button>
            </div>
            <div class="table-wrap"><table>
                <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th>Created</th><th class="text-right">Actions</th></tr></thead>
                <tbody>
                    @for (u of users(); track u.id) {
                        <tr>
                            <td><strong>{{ u.name }}</strong>
                                @if (u.id === auth.currentUser()?.id) { <span class="badge badge-neutral">You</span> }
                            </td>
                            <td class="mono">{{ u.username }}</td>
                            <td><span class="role-badge" [class.role-admin]="u.role === 'admin'" [class.role-cashier]="u.role === 'cashier'">{{ u.role }}</span></td>
                            <td>
                                @if (u.active) { <span class="badge badge-success">Active</span> }
                                @else { <span class="badge badge-danger">Deactivated</span> }
                            </td>
                            <td class="nowrap text-muted">{{ formatDate(dateKey(u.createdAt)) }}</td>
                            <td class="text-right nowrap">
                                <button type="button" class="btn btn-secondary btn-sm" (click)="openEdit(u)">Edit</button>
                                <button type="button" class="btn btn-secondary btn-sm" (click)="openPassword(u)">Password</button>
                                <button type="button" class="btn btn-secondary btn-sm" (click)="toggle(u)">{{ u.active ? 'Deactivate' : 'Activate' }}</button>
                                <button type="button" class="btn btn-danger btn-sm" (click)="remove(u)">Delete</button>
                            </td>
                        </tr>
                    }
                </tbody>
            </table></div>
        </div>

        <div class="card">
            <div class="card-header">
                <div><div class="card-title">Demo Data</div><div class="card-subtitle">Restore the original sample products, users, and sales. This clears all changes saved in this browser.</div></div>
                <button type="button" class="btn btn-danger btn-sm" (click)="resetDemo()">Reset Demo Data</button>
            </div>
        </div>

        @if (showForm()) {
            <div class="modal-backdrop" role="dialog" aria-modal="true" (click)="closeForm()">
                <div class="modal" (click)="$event.stopPropagation()">
                    <div class="modal-header">
                        <h3>{{ editing() ? 'Edit User' : 'Add New User' }}</h3>
                        <button type="button" class="modal-close" aria-label="Close" (click)="closeForm()">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form (ngSubmit)="saveForm()">
                            <div class="form-group">
                                <label for="u-name">Full Name</label>
                                <input id="u-name" required [ngModel]="form().name" (ngModelChange)="setField('name', $event)" placeholder="e.g. Ana Reyes">
                            </div>
                            <div class="form-group">
                                <label for="u-username">Username</label>
                                <input id="u-username" required [ngModel]="form().username" (ngModelChange)="setField('username', $event)" placeholder="Login username">
                            </div>
                            <div class="form-group">
                                <label for="u-role">Role</label>
                                <select id="u-role" [ngModel]="form().role" (ngModelChange)="setField('role', $event)">
                                    <option value="cashier">Cashier — sell only</option>
                                    <option value="admin">Admin — full access</option>
                                </select>
                            </div>
                            @if (!editing()) {
                                <div class="form-group">
                                    <label for="u-password">Password</label>
                                    <input id="u-password" type="text" required minlength="4" [ngModel]="form().password" (ngModelChange)="setField('password', $event)" placeholder="At least 4 characters">
                                </div>
                            }
                            @if (formError()) { <p class="form-error">{{ formError() }}</p> }
                            <div class="modal-footer" style="padding:16px 0 0;border:none;">
                                <button type="button" class="btn btn-secondary" (click)="closeForm()">Cancel</button>
                                <button type="submit" class="btn btn-primary">{{ editing() ? 'Save Changes' : 'Add User' }}</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        }

        @if (passUser(); as u) {
            <div class="modal-backdrop" role="dialog" aria-modal="true" (click)="passUser.set(null)">
                <div class="modal" (click)="$event.stopPropagation()">
                    <div class="modal-header">
                        <h3>Reset Password</h3>
                        <button type="button" class="modal-close" aria-label="Close" (click)="passUser.set(null)">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form (ngSubmit)="savePassword()">
                            <p class="text-muted" style="margin-bottom:14px;">Set a new password for <strong>{{ u.name }}</strong> ({{ u.username }}).</p>
                            <div class="form-group">
                                <label for="new-pass">New Password</label>
                                <input id="new-pass" type="text" required minlength="4" [ngModel]="newPass()" (ngModelChange)="newPass.set($event)" placeholder="At least 4 characters">
                            </div>
                            @if (passError()) { <p class="form-error">{{ passError() }}</p> }
                            <div class="modal-footer" style="padding:16px 0 0;border:none;">
                                <button type="button" class="btn btn-secondary" (click)="passUser.set(null)">Cancel</button>
                                <button type="submit" class="btn btn-primary">Save Password</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        }
    `
})
export class UsersComponent {
    readonly store = inject(PosStoreService);
    readonly auth = inject(AuthService);
    readonly toast = inject(ToastService);
    readonly formatDate = formatDate;
    readonly dateKey = dateKey;

    readonly showForm = signal(false);
    readonly editing = signal<User | null>(null);
    readonly form = signal<UserForm>(emptyForm());
    readonly formError = signal('');
    readonly passUser = signal<User | null>(null);
    readonly newPass = signal('');
    readonly passError = signal('');

    readonly users = computed(() =>
        this.store.data().users.slice().sort((a, b) =>
            (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) || a.name.localeCompare(b.name)
        )
    );

    setField<K extends keyof UserForm>(key: K, value: UserForm[K]): void {
        this.form.update((f) => ({ ...f, [key]: value }));
    }

    openAdd(): void {
        this.editing.set(null);
        this.form.set(emptyForm());
        this.formError.set('');
        this.showForm.set(true);
    }

    openEdit(u: User): void {
        this.editing.set(u);
        this.form.set({ name: u.name, username: u.username, role: u.role, password: '' });
        this.formError.set('');
        this.showForm.set(true);
    }

    closeForm(): void {
        this.showForm.set(false);
    }

    saveForm(): void {
        const f = this.form();
        const name = f.name.trim();
        const username = f.username.trim().toLowerCase();
        if (!name || !username || !/^[a-z0-9._-]+$/.test(username)) {
            this.formError.set('Enter a name and a username (letters, numbers, dot, underscore, or dash).');
            return;
        }
        if (!this.editing() && f.password.length < 4) {
            this.formError.set('Password must be at least 4 characters.');
            return;
        }
        const editing = this.editing();
        const result = editing
            ? this.store.updateUser(editing.id, { name, username, role: f.role }, this.auth.currentUser()!.id)
            : this.store.addUser({ name, username, password: f.password, role: f.role });
        if (!result.ok) {
            this.formError.set(result.message ?? 'Could not save user.');
            return;
        }
        this.toast.show(editing ? 'User updated.' : 'User added.', 'success');
        this.closeForm();
    }

    openPassword(u: User): void {
        this.passUser.set(u);
        this.newPass.set('');
        this.passError.set('');
    }

    savePassword(): void {
        const u = this.passUser();
        if (!u) return;
        if (this.newPass().length < 4) {
            this.passError.set('Password must be at least 4 characters.');
            return;
        }
        this.store.setPassword(u.id, this.newPass());
        this.passUser.set(null);
        this.toast.show('Password updated.', 'success');
    }

    toggle(u: User): void {
        const result = this.store.toggleUser(u.id, this.auth.currentUser()!.id);
        if (!result.ok) {
            this.toast.show(result.message ?? 'Cannot change account status.', 'error');
            return;
        }
        this.toast.show('Account ' + (u.active ? 'deactivated.' : 'activated.'), 'success');
    }

    remove(u: User): void {
        if (!confirm(`Delete user "${u.name}"?`)) return;
        const result = this.store.deleteUser(u.id, this.auth.currentUser()!.id);
        if (!result.ok) {
            this.toast.show(result.message ?? 'Cannot delete user.', 'error');
            return;
        }
        this.toast.show('User deleted.', 'success');
    }

    resetDemo(): void {
        if (!confirm('Reset all demo data? All products, users, and transactions will be replaced with the original samples.')) return;
        this.store.resetDemoData();
        this.auth.refresh();
        this.toast.show('Demo data restored.', 'success');
    }
}
