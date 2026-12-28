import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'hazina_privacy_blur';

@Injectable({ providedIn: 'root' })
export class PrivacyService {
  private readonly _blurred = signal<boolean>(this.readInitial());
  readonly isBlurred = this._blurred.asReadonly();

  toggle(): void {
    const next = !this._blurred();
    this._blurred.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }

  private readInitial(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}
