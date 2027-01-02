import { AfterViewInit, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth-service';
import { GoogleGsiService } from '../../core/auth/google-gsi.service';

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
      <div class="card border-0 overflow-hidden auth-shell">
        <div class="row g-0">
          <div class="col-lg-5 auth-hero p-4 p-lg-5 d-flex flex-column justify-content-between">
            <div>
              <div class="d-inline-flex align-items-center gap-2 mb-4">
                <img src="hazina-icon.png" alt="Hazina" width="40" height="40" class="rounded-3" />
                <span class="fs-4 fw-medium text-white">Hazina</span>
              </div>
              <h1 class="h3 fw-medium text-white mb-3">
                Quietly precise banking for Kenyan Chamas.
              </h1>
              <p class="hero-copy mb-4">
                Run contribution pots, merry-go-round turns, custom roles, and M-Pesa reconciliation
                on an immutable double-entry ledger.
              </p>
            </div>

            <div class="small border-top hero-divider pt-3">
              <div class="d-flex align-items-center gap-2 mb-2 text-white">
                <i class="bi bi-shield-check text-periwinkle" aria-hidden="true"></i>
                <span>Segregated Chair, Treasurer, Secretary &amp; Custom roles</span>
              </div>
              <div class="d-flex align-items-center gap-2 mb-3 text-white">
                <i class="bi bi-phone text-periwinkle" aria-hidden="true"></i>
                <span>Offline-first Android companion with M-Pesa SMS split pay</span>
              </div>
              <a
                [href]="apkUrl"
                class="btn btn-sm hero-pill w-100 d-inline-flex align-items-center justify-content-center gap-2">
                <i class="bi bi-android2" aria-hidden="true"></i>
                <span>Download Android App (APK)</span>
              </a>
            </div>
          </div>

          <div class="col-lg-7 p-4 p-lg-5 bg-white">
            <div class="eyebrow mb-1">MEMBER &amp; OFFICIAL ACCESS</div>
            <h2 class="h4 fw-medium mb-1">Sign in to your Chama</h2>
            <p class="text-secondary small mb-4">
              Continue in one tap with Google, or use your email or Kenyan phone number.
            </p>

            @if (errorMessage()) {
              <div class="alert alert-danger py-2 small" role="alert">
                {{ errorMessage() }}
              </div>
            }

            <!-- Real 1-Tap Google Identity Services Button -->
            <div class="d-flex justify-content-center mb-3">
              <div #googleBtnHost class="google-btn-host"></div>
            </div>

            <div class="d-flex align-items-center gap-2 my-3 text-secondary small">
              <hr class="flex-grow-1 my-0" />
              <span>or with email / phone</span>
              <hr class="flex-grow-1 my-0" />
            </div>

            <form (ngSubmit)="onSubmit()">
              <div class="mb-3">
                <label for="loginIdentifier" class="form-label small fw-medium">
                  Email or Kenyan Phone
                </label>
                <input
                  id="loginIdentifier"
                  type="text"
                  class="form-control"
                  name="identifier"
                  [(ngModel)]="identifier"
                  placeholder="0712 345 678 or you@email.com"
                  required />
              </div>

              <div class="mb-4">
                <label for="loginPassword" class="form-label small fw-medium">Password</label>
                <input
                  id="loginPassword"
                  type="password"
                  class="form-control"
                  name="password"
                  [(ngModel)]="password"
                  placeholder="Enter your password"
                  required />
              </div>

              <button type="submit" class="btn btn-primary w-100 py-2" [disabled]="loading()">
                {{ loading() ? 'Signing in...' : 'Sign In' }}
              </button>
            </form>

            <div class="mt-4 pt-3 border-top">
              <button
                type="button"
                class="btn btn-sm btn-link text-decoration-none p-0 text-secondary"
                (click)="showDemos.set(!showDemos())">
                {{ showDemos() ? 'Hide Demo Accounts' : 'Explore with Quick Demo Accounts' }}
              </button>
              @if (showDemos()) {
                <div class="d-flex flex-wrap gap-2 mt-2">
                  @for (demo of demoAccounts; track demo.email) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      (click)="fillDemo(demo.email)">
                      {{ demo.label }} · {{ demo.role }}
                    </button>
                  }
                </div>
              }
            </div>

            <div class="mt-4 text-center small text-secondary">
              New to Hazina?
              <a routerLink="/auth/register" class="fw-medium text-primary text-decoration-none">
                Create a free account
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: `
    .auth-page {
      background-color: #fbfcfd;
    }

    .auth-shell {
      width: 100%;
      max-width: 940px;
      border-radius: 1.25rem;
      box-shadow: 0 2px 18px rgb(23 23 33 / 6%);
    }

    .auth-hero {
      background-color: #171721;
      color: #ededf3;
    }

    .hero-copy {
      color: #c3c3cc;
      font-size: 0.95rem;
      line-height: 1.5;
    }

    .hero-divider {
      border-color: rgb(195 195 204 / 20%) !important;
    }

    .text-periwinkle {
      color: #9cb4e8;
    }

    .hero-pill {
      border-radius: 999px;
      background-color: rgb(156 180 232 / 18%);
      color: #ededf3;
      border: 0;
      padding: 0.5rem 1rem;
    }

    .hero-pill:hover {
      background-color: rgb(156 180 232 / 28%);
      color: #ffffff;
    }

    .eyebrow {
      font-size: 0.72rem;
      letter-spacing: 0.06em;
      color: #554e7b;
      font-weight: 500;
    }

    .google-btn-host {
      min-height: 44px;
    }
  `,
})
export class LoginPage implements AfterViewInit {
  private readonly auth = inject(AuthService);
  private readonly gsi = inject(GoogleGsiService);
  private readonly router = inject(Router);
  private readonly googleBtnHost = viewChild<ElementRef<HTMLDivElement>>('googleBtnHost');

  protected readonly apkUrl = environment.androidApkUrl;
  protected identifier = '';
  protected password = '';
  protected readonly loading = signal(false);
  protected readonly showDemos = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly demoAccounts: DemoAccount[] = [
    { label: 'Wanjiku', role: 'CHAIR', email: 'chair@hazina.demo' },
    { label: 'Brian', role: 'Asst CHAIR', email: 'brian@hazina.demo' },
    { label: 'Otieno', role: 'TREASURER', email: 'treasurer@hazina.demo' },
    { label: 'Amina', role: 'SECRETARY', email: 'secretary@hazina.demo' },
    { label: 'Kamau', role: 'MEMBER', email: 'kamau@hazina.demo' },
  ];

  ngAfterViewInit(): void {
    const el = this.googleBtnHost()?.nativeElement;
    if (!el) return;
    this.gsi.renderButton(el, {
      text: 'continue_with',
      onCredential: idToken => void this.handleGoogleCredential(idToken),
    });
  }

  private async handleGoogleCredential(idToken: string): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.signInWithGoogle({ idToken });
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Google sign-in could not reach the Hazina server.');
    } finally {
      this.loading.set(false);
    }
  }

  protected fillDemo(email: string): void {
    this.identifier = email;
    this.password = 'Hazina#2026';
    void this.onSubmit();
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
