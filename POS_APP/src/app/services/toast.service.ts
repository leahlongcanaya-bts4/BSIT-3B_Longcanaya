import { Injectable, signal } from '@angular/core';

export interface ToastMessage {
    id: number;
    message: string;
    type?: 'success' | 'error';
}

@Injectable({ providedIn: 'root' })
export class ToastService {
    readonly toasts = signal<ToastMessage[]>([]);
    private nextId = 1;

    show(message: string, type?: 'success' | 'error'): void {
        const id = this.nextId++;
        this.toasts.update((list) => [...list, { id, message, type }]);
        setTimeout(() => {
            this.toasts.update((list) => list.filter((t) => t.id !== id));
        }, 3200);
    }
}
