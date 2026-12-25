import { computed, Injectable, signal } from '@angular/core';
import { User } from '../models/pos.models';
import { PosStoreService } from './pos-store.service';

const SESSION_KEY = 'pos_app_session_v1';

@Injectable({ providedIn: 'root' })
export class AuthService {
    readonly currentUser = signal<User | null>(null);
    readonly isAdmin = computed(() => this.currentUser()?.role === 'admin');

    constructor(private readonly store: PosStoreService) {
        this.currentUser.set(this.restore());
    }

    private restore(): User | null {
        try {
            const id = sessionStorage.getItem(SESSION_KEY);
            return id ? this.store.data().users.find((u) => u.id === id && u.active) ?? null : null;
        } catch {
            return null;
        }
    }

    refresh(): void {
        const user = this.currentUser();
        this.currentUser.set(user ? this.store.data().users.find((u) => u.id === user.id && u.active) ?? null : null);
    }

    login(username: string, password: string): { ok: boolean; message?: string } {
        const u = String(username || '').trim().toLowerCase();
        const p = String(password || '');
        const user = this.store.data().users.find((x) => x.username.toLowerCase() === u && x.password === p);
        if (!user) return { ok: false, message: 'Invalid username or password.' };
        if (!user.active) return { ok: false, message: 'This account is deactivated. Contact an administrator.' };
        sessionStorage.setItem(SESSION_KEY, user.id);
        this.currentUser.set(user);
        return { ok: true };
    }

    logout(): void {
        sessionStorage.removeItem(SESSION_KEY);
        this.currentUser.set(null);
    }
}
