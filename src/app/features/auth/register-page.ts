import { AfterViewInit, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { GoogleGsiService } from '../../core/auth/google-gsi.service';

@Component({
  selector: 'app-register-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-page min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div class="card border-0 p-4 p-lg-5 bg-white auth-card">
        <div class="d-flex align-items-center gap-2 mb-3">
          <img src="hazina-icon.png" alt="Hazina" width="36" height="36" class="rounded-3" />
          <span class="fs-5 fw-medium">Hazina</span>
        </div>

        <div class="mb-4">
          <h1 class="h4 fw-medium mb-1">Create your Hazina Account</h1>
          <p class="text-secondary small mb-0">
            Start a new Chama or auto-claim your pre-onboarded membership using your phone number.
          </p>
        </div>

        @if (errorMessage()) {
          <div class="alert alert-danger py-2 small" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <!-- Real 1-Tap Google Identity Services Sign-Up -->
        <div class="d-flex justify-content-center mb-3">
          <div #googleBtnHost class="google-btn-host"></div>
        </div>

        <div class="d-flex align-items-center gap-2 my-3 text-secondary small">
          <hr class="flex-grow-1 my-0" />
          <span>or create with phone &amp; email</span>
          <hr class="flex-grow-1 my-0" />
        </div>

        <form (ngSubmit)="onSubmit()">
          <div class="mb-3">
            <label for="regFullName" class="form-label small fw-medium">Full Name</label>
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
              <label for="regEmail" class="form-label small fw-medium">Email</label>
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
              <label for="regPhone" class="form-label small fw-medium">M-Pesa Phone</label>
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
            <label for="regPassword" class="form-label small fw-medium">
              Password (min 8 chars)
            </label>
            <input
              id="regPassword"
              type="password"
              class="form-control"
              name="password"
              [(ngModel)]="password"
              required />
          </div>

          <div class="mb-4">
            <label for="regInviteCode" class="form-label small fw-medium">
              Chama Invite Code <span class="text-secondary fw-normal">(optional)</span>
            </label>
            <input
              id="regInviteCode"
              type="text"
              class="form-control"
              name="inviteCode"
              [(ngModel)]="inviteCode"
              placeholder="e.g. HZN-COUSINS" />
          </div>

          <button type="submit" class="btn btn-primary w-100 py-2" [disabled]="loading()">
            {{ loading() ? 'Creating account...' : 'Create Account' }}
          </button>
        </form>

        <div class="mt-4 text-center small text-secondary">
          Already registered?
          <a routerLink="/auth/login" class="fw-medium text-primary text-decoration-none">
            Sign in
          </a>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-page {
      background-color: #fbfcfd;
    }

    .auth-card {
      max-width: 500px;
      width: 100%;
      border-radius: 1.25rem;
      box-shadow: 0 2px 18px rgb(23 23 33 / 6%);
    }

    .google-btn-host {
      min-height: 44px;
    }
  `,
})
export class RegisterPage implements AfterViewInit {
  private readonly auth = inject(AuthService);
  private readonly gsi = inject(GoogleGsiService);
  private readonly router = inject(Router);
  private readonly googleBtnHost = viewChild<ElementRef<HTMLDivElement>>('googleBtnHost');

  protected fullName = '';
  protected email = '';
  protected phone = '';
  protected password = '';
  protected inviteCode = '';
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');

  ngAfterViewInit(): void {
    const el = this.googleBtnHost()?.nativeElement;
    if (!el) return;
    this.gsi.renderButton(el, {
      text: 'signup_with',
      onCredential: idToken => void this.handleGoogleCredential(idToken),
    });
  }

  private async handleGoogleCredential(idToken: string): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.signInWithGoogle({
        idToken,
        ...(this.phone.trim() ? { phone: this.phone.trim() } : {}),
        ...(this.inviteCode.trim() ? { inviteCode: this.inviteCode.trim() } : {}),
      });
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Google sign-up failed. Please try again.');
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
