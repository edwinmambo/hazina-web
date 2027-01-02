import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';

@Component({
  selector: 'app-register-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-page min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div
        class="card shadow-lg border-0 p-4 p-lg-5 bg-white"
        style="max-width: 520px; width: 100%">
        <div class="mb-4">
          <h1 class="h4 fw-bold mb-1">Create your Hazina Account</h1>
          <p class="text-muted small mb-0">
            Start a new Chama or claim your pre-onboarded membership using your phone number.
          </p>
        </div>

        @if (errorMessage()) {
          <div class="alert alert-danger py-2 small" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <button
          type="button"
          class="btn btn-outline-dark w-100 py-2 fw-semibold mb-3 d-flex align-items-center justify-content-center gap-2"
          [disabled]="loading()"
          (click)="onGoogleQuickSignUp()">
          <i class="bi bi-google text-danger" aria-hidden="true"></i>
          <span>Sign up with Google</span>
        </button>

        <div class="d-flex align-items-center gap-2 my-3 text-muted small">
          <hr class="flex-grow-1 my-0" />
          <span>or create with phone &amp; email</span>
          <hr class="flex-grow-1 my-0" />
        </div>

        <form (ngSubmit)="onSubmit()">
          <div class="mb-3">
            <label for="regFullName" class="form-label fw-semibold">Full Name</label>
            <input
              id="regFullName"
              type="text"
              class="form-control"
              name="fullName"
              [(ngModel)]="fullName"
              placeholder="e.g. Njeri Kariuki"
              required />
          </div>

          <div class="row g-2 mb-3">
            <div class="col-sm-6">
              <label for="regEmail" class="form-label fw-semibold">Email</label>
              <input
                id="regEmail"
                type="email"
                class="form-control"
                name="email"
                [(ngModel)]="email"
                placeholder="njeri@example.co.ke"
                required />
            </div>
            <div class="col-sm-6">
              <label for="regPhone" class="form-label fw-semibold">M-Pesa Phone</label>
              <input
                id="regPhone"
                type="tel"
                class="form-control"
                name="phone"
                [(ngModel)]="phone"
                placeholder="0712345678"
                required />
            </div>
          </div>

          <div class="mb-3">
            <label for="regPassword" class="form-label fw-semibold">Password (min 8 chars)</label>
            <input
              id="regPassword"
              type="password"
              class="form-control"
              name="password"
              [(ngModel)]="password"
              required />
          </div>

          <div class="mb-4">
            <label for="regInviteCode" class="form-label fw-semibold">
              Chama Invite Code <span class="text-muted fw-normal">(optional)</span>
            </label>
            <input
              id="regInviteCode"
              type="text"
              class="form-control"
              name="inviteCode"
              [(ngModel)]="inviteCode"
              placeholder="e.g. HZN-COUSINS" />
          </div>

          <button
            type="submit"
            class="btn btn-primary w-100 py-2 fw-semibold"
            [disabled]="loading()">
            {{ loading() ? 'Creating account...' : 'Create Account' }}
          </button>
        </form>

        <div class="mt-4 text-center small">
          Already registered?
          <a routerLink="/auth/login" class="fw-semibold text-decoration-none">Sign in</a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-page {
      background: radial-gradient(circle at top left, #fee9e4 0%, #fff8f6 58%, #f3ded9 100%);
    }
  `,
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected fullName = '';
  protected email = '';
  protected phone = '';
  protected password = '';
  protected inviteCode = '';
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');

  protected async onGoogleQuickSignUp(): Promise<void> {
    if (!this.email.trim().includes('@')) {
      this.errorMessage.set('Enter your Google email below first, then click Sign up with Google.');
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.signInWithGoogle({
        email: this.email.trim(),
        ...(this.fullName.trim() ? { fullName: this.fullName.trim() } : {}),
        ...(this.phone.trim() ? { phone: this.phone.trim() } : {}),
        ...(this.inviteCode.trim() ? { inviteCode: this.inviteCode.trim() } : {}),
      });
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Google sign-up failed. Verify the API server is running.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async onSubmit(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.register({
        fullName: this.fullName.trim(),
        email: this.email.trim(),
        phone: this.phone.trim(),
        password: this.password,
        ...(this.inviteCode.trim() ? { inviteCode: this.inviteCode.trim() } : {}),
      });
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set(
        'Registration failed. Check Kenyan phone format (07XXXXXXXX) and ensure email/phone is unique.'
      );
    } finally {
      this.loading.set(false);
    }
  }
}
