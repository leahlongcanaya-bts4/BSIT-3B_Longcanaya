import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { Role } from '../models/pos.models';

export function homeRoute(auth: AuthService = inject(AuthService)): string {
    return auth.isAdmin() ? '/dashboard' : '/sell';
}

export const authGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.currentUser() ? true : router.createUrlTree(['/login']);
};

export const loginGuard: CanActivateFn = () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.currentUser() ? router.createUrlTree([homeRoute()]) : true;
};

export function roleGuard(role: Role): CanActivateFn {
    return () => {
        const auth = inject(AuthService);
        const router = inject(Router);
        return auth.currentUser()?.role === role ? true : router.createUrlTree([homeRoute()]);
    };
}
