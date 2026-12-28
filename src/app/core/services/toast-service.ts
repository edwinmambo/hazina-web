import { Injectable, signal } from '@angular/core';

export interface ToastNotice {
  id: number;
  kind: 'success' | 'danger' | 'info';
  message: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly _toasts = signal<ToastNotice[]>([]);
  readonly toasts = this._toasts.asReadonly();

  show(message: string, kind: ToastNotice['kind'] = 'success'): void {
    const id = this.nextId++;
    this._toasts.update(list => [...list, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), 4500);
  }

  dismiss(id: number): void {
    this._toasts.update(list => list.filter(item => item.id !== id));
  }
}
