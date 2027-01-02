import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';

interface DemoAccount {
  label: string;
  role: string;
  email: string;
}

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-page min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div class="card shadow-lg border-0 overflow-hidden auth-shell">
        <div class="row g-0">
          <div
            class="col-lg-5 auth-hero text-white p-4 p-lg-5 d-flex flex-column justify-content-between">
            <div>
              <div class="d-inline-flex align-items-center gap-2 mb-4">
                <span
                  class="hero-logo fw-bold d-inline-flex align-items-center justify-content-center">
                  H
                </span>
                <span class="fs-4 fw-bold">Hazina</span>
              </div>
              <h1 class="h3 fw-bold mb-3">Transparent Chama &amp; Merry-Go-Round OS</h1>
              <p class="text-white-50 mb-4">
                Configure custom contribution pots, peer-transparent merry-go-round turns, special
                occasions, and optional Chama loans backed by an immutable double-entry ledger.
              </p>
            </div>

            <div class="small border-top border-secondary pt-3">
              <div class="d-flex align-items-center gap-2 mb-1">
                <i class="bi bi-shield-lock-fill text-warning" aria-hidden="true"></i>
                <span>Segregated Chair, Treasurer, Secretary &amp; Member roles</span>
              </div>
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-phone-vibrate-fill text-info" aria-hidden="true"></i>
                <span>Daraja-ready M-Pesa &amp; offline mobile sync</span>
              </div>
            </div>
          </div>

          <div class="col-lg-7 p-4 p-lg-5 bg-white">
            <h2 class="h4 fw-bold mb-1">Sign in to your Chama</h2>
            <p class="text-muted small mb-4">
              Use your email address or Kenyan phone number (e.g. <code>0712000002</code>).
            </p>

            @if (errorMessage()) {
              <div class="alert alert-danger py-2 small" role="alert">
                {{ errorMessage() }}
              </div>
            }

            <button
              type="button"
              class="btn btn-outline-dark w-100 py-2 fw-semibold mb-3 d-flex align-items-center justify-content-center gap-2"
              [disabled]="loading()"
              (click)="showGoogleModal.set(true)">
              <i class="bi bi-google text-danger" aria-hidden="true"></i>
              <span>Continue with Google</span>
            </button>

            <div class="d-flex align-items-center gap-2 my-3 text-muted small">
              <hr class="flex-grow-1 my-0" />
              <span>or sign in with email / phone</span>
              <hr class="flex-grow-1 my-0" />
            </div>

            <form (ngSubmit)="onSubmit()">
              <div class="mb-3">
                <label for="loginIdentifier" class="form-label fw-semibold">
                  Email or Phone Number
                </label>
                <input
                  id="loginIdentifier"
                  type="text"
                  class="form-control"
                  name="identifier"
                  [(ngModel)]="identifier"
                  placeholder="treasurer@hazina.demo or 0712000002"
                  required />
              </div>

              <div class="mb-3">
                <label for="loginPassword" class="form-label fw-semibold">Password</label>
                <input
                  id="loginPassword"
                  type="password"
                  class="form-control"
                  name="password"
                  [(ngModel)]="password"
                  placeholder="Enter your password"
                  required />
              </div>

              <button
                type="submit"
                class="btn btn-primary w-100 py-2 fw-semibold"
                [disabled]="loading()">
                {{ loading() ? 'Signing in...' : 'Sign In' }}
              </button>
            </form>

            <div class="mt-4 pt-3 border-top">
              <div class="text-muted small fw-semibold mb-2">
                Quick Demo Access — Wamuyu Cousins Chama &amp; Kilimani Twende:
              </div>
              <div class="d-flex flex-wrap gap-2">
                @for (demo of demoAccounts; track demo.email) {
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary"
                    (click)="fillDemo(demo.email)">
                    {{ demo.label }} <span class="badge text-bg-light ms-1">{{ demo.role }}</span>
                  </button>
                }
              </div>
            </div>

            <div class="mt-4 text-center small">
              New to Hazina?
              <a routerLink="/auth/register" class="fw-semibold text-decoration-none">
                Create an account
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>

    @if (showGoogleModal()) {
      <div
        class="modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="webGoogleModalTitle">
        <div class="card shadow-lg border-0" style="max-width: 420px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="webGoogleModalTitle" class="h6 fw-bold mb-0">
              <i class="bi bi-google text-danger me-2" aria-hidden="true"></i>Continue with Google
            </h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close"
              (click)="showGoogleModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitGoogleSignIn()">
              <div class="mb-3">
                <label for="googleEmailInput" class="form-label fw-semibold">Google Email</label>
                <input
                  id="googleEmailInput"
                  type="email"
                  class="form-control"
                  name="googleEmail"
                  [(ngModel)]="googleEmail"
                  placeholder="you@gmail.com"
                  required />
              </div>
              <div class="mb-3">
                <label for="googleNameInput" class="form-label fw-semibold">
                  Full Name <span class="text-muted fw-normal">(optional)</span>
                </label>
                <input
                  id="googleNameInput"
                  type="text"
                  class="form-control"
                  name="googleName"
                  [(ngModel)]="googleName"
                  placeholder="e.g. Edwin Mambo" />
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="loading()">
                {{ loading() ? 'Connecting...' : 'Continue with Google' }}
              </button>
            </form>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .modal-overlay {
      position: fixed;
      inset: 0;
      background-color: rgb(17 19 24 / 55%);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1055;
      padding: 1rem;
    }
    .auth-page {
      background: radial-gradient(circle at top left, #fee9e4 0%, #fff8f6 58%, #f3ded9 100%);
    }

    .auth-shell {
      width: 100%;
      max-width: 920px;
      border-radius: 1.5rem;
    }

    .auth-hero {
      background: linear-gradient(160deg, #241916 0%, #5f1600 55%, #882c0d 100%);
    }

    .hero-logo {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      background-color: #ffb59f;
      color: #5f1600;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected identifier = '';
  protected password = '';
  protected googleEmail = '';
  protected googleName = '';
  protected readonly showGoogleModal = signal(false);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly demoAccounts: DemoAccount[] = [
    { label: 'Wanjiku', role: 'CHAIR', email: 'chair@hazina.demo' },
    { label: 'Brian', role: 'Asst CHAIR', email: 'brian@hazina.demo' },
    { label: 'Otieno', role: 'TREASURER', email: 'treasurer@hazina.demo' },
    { label: 'Amina', role: 'SECRETARY', email: 'secretary@hazina.demo' },
    { label: 'Kamau', role: 'MEMBER', email: 'kamau@hazina.demo' },
  ];

  protected fillDemo(email: string): void {
    this.identifier = email;
    this.password = 'Hazina#2026';
    void this.onSubmit();
  }

  protected async submitGoogleSignIn(): Promise<void> {
    if (!this.googleEmail.trim().includes('@')) return;
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.signInWithGoogle({
        email: this.googleEmail.trim(),
        ...(this.googleName.trim() ? { fullName: this.googleName.trim() } : {}),
      });
      this.showGoogleModal.set(false);
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Google sign-in failed. Verify the API server is running.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async onSubmit(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.login(this.identifier.trim(), this.password);
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Invalid email/phone or password. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }
}
