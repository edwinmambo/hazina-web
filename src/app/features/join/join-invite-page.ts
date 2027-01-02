import { HttpClient } from '@angular/common/http';
import { AfterViewInit, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth-service';
import { GoogleGsiService } from '../../core/auth/google-gsi.service';
import { resolveHazinaApiUrl } from '../../core/config/api-url.util';
import { HazinaApiService } from '../../core/services/hazina-api-service';

interface InvitePreview {
  id: string;
  name: string;
  description: string | null;
  currency: string;
  enableLoans: boolean;
  memberCount: number;
  inviteCode: string;
}

/**
 * Smart WhatsApp Invite Landing Page (`/join/:code`):
 * 1. Displays live Chama preview
 * 2. Offers 1-tap Android APK Download (latest release) OR Open in Hazina App (`hazina://join/:code`)
 * 3. Lets members Continue on Web Browser via real 1-tap Google Sign-In or Phone/Email + WhatsApp/SMS choice
 */
@Component({
  selector: 'app-join-invite-page',
  imports: [FormsModule, RouterLink],
  template: `
    <div class="join-page min-vh-100 d-flex flex-column">
      <header class="join-nav px-4 py-3 d-flex justify-content-between align-items-center">
        <a
          routerLink="/auth/login"
          class="d-inline-flex align-items-center gap-2 text-decoration-none">
          <img src="hazina-icon.png" alt="Hazina" width="34" height="34" class="rounded-3" />
          <span class="fs-5 fw-medium text-white">Hazina</span>
        </a>
        <a [href]="apkUrl" class="btn btn-sm nav-apk-pill">
          <i class="bi bi-android2 me-1" aria-hidden="true"></i>Download App
        </a>
      </header>

      <main class="container py-5 flex-grow-1" style="max-width: 680px">
        <!-- Chama Preview Banner (Mercury Night Card) -->
        <div class="night-card p-4 p-md-5 mb-4">
          <div class="eyebrow-dark mb-2">CHAMA INVITATION · {{ inviteCode() }}</div>
          @if (loadingPreview()) {
            <h1 class="h3 text-white mb-2">Loading Chama details...</h1>
          } @else if (preview(); as ch) {
            <h1 class="h2 text-white mb-2">{{ ch.name }}</h1>
            @if (ch.description) {
              <p class="fog-copy mb-3">{{ ch.description }}</p>
            }
            <div class="d-flex flex-wrap gap-2">
              <span class="meta-pill">{{ ch.memberCount }} active members</span>
              <span class="meta-pill">
                {{ ch.enableLoans ? 'Savings &amp; Loans' : 'Savings &amp; Merry-Go-Round' }}
              </span>
            </div>
          } @else {
            <h1 class="h3 text-white mb-2">Join your Chama on Hazina</h1>
            <p class="fog-copy mb-0">
              Invite Code: <strong class="text-white">{{ inviteCode() }}</strong>
            </p>
          }
        </div>

        <!-- Choice 1: Android App Download / Deep Link -->
        <div class="lavender-card p-4 mb-4">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div class="eyebrow-light mb-1">RECOMMENDED ON ANDROID</div>
              <h2 class="h5 mb-1">Get the Hazina Android App</h2>
              <p class="text-secondary small mb-0">
                Works offline with M-Pesa SMS split pay, biometric PIN lock, and instant WhatsApp
                updates.
              </p>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <a [href]="apkUrl" class="btn btn-primary px-4">
                <i class="bi bi-download me-2" aria-hidden="true"></i>Download Android APK
              </a>
              <a [href]="'hazina://join/' + inviteCode()" class="btn btn-outline-primary px-3">
                Already installed? Open App
              </a>
            </div>
          </div>
        </div>

        <!-- Choice 2: Continue Directly on Web Browser -->
        <div class="card border-0 p-4 p-md-5 web-card">
          <div class="eyebrow-light mb-1">OR CONTINUE ON WEB BROWSER</div>
          <h2 class="h5 mb-1">Accept invite right here</h2>
          <p class="text-secondary small mb-3">
            Works on iPhone, desktop, or Android without installing anything.
          </p>

          @if (errorMessage()) {
            <div class="alert alert-danger py-2 small" role="alert">{{ errorMessage() }}</div>
          }

          <div class="mb-4">
            <div class="small fw-medium mb-2">Preferred communication channel</div>
            <div class="btn-group w-100" role="group" aria-label="Preferred contact channel">
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-primary]="preferredChannel === 'WHATSAPP'"
                [class.btn-outline-secondary]="preferredChannel !== 'WHATSAPP'"
                (click)="preferredChannel = 'WHATSAPP'">
                <i class="bi bi-whatsapp me-1" aria-hidden="true"></i>WhatsApp
              </button>
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-primary]="preferredChannel === 'SMS'"
                [class.btn-outline-secondary]="preferredChannel !== 'SMS'"
                (click)="preferredChannel = 'SMS'">
                <i class="bi bi-chat-dots me-1" aria-hidden="true"></i>SMS
              </button>
            </div>
          </div>

          @if (auth.isAuthenticated()) {
            <div class="p-3 rounded-3 bg-light mb-3 small">
              Signed in as <strong>{{ auth.user()?.fullName }}</strong> ({{ auth.user()?.phone }})
            </div>
            <button
              type="button"
              class="btn btn-primary w-100 py-2"
              [disabled]="busy()"
              (click)="acceptWhileSignedIn()">
              {{ busy() ? 'Joining Chama...' : 'Confirm &amp; Join Chama' }}
            </button>
          } @else {
            <div class="d-flex justify-content-center mb-3">
              <div #googleBtnHost class="google-btn-host"></div>
            </div>

            <div class="d-flex align-items-center gap-2 my-3 text-secondary small">
              <hr class="flex-grow-1 my-0" />
              <span>or create account with phone</span>
              <hr class="flex-grow-1 my-0" />
            </div>

            <form (ngSubmit)="registerAndJoin()">
              <div class="row g-2 mb-3">
                <div class="col-sm-6">
                  <label for="joinFullName" class="form-label small fw-medium">Full Name</label>
                  <input
                    id="joinFullName"
                    type="text"
                    class="form-control"
                    name="fullName"
                    [(ngModel)]="fullName"
                    placeholder="Grace Wanjiku"
                    required />
                </div>
                <div class="col-sm-6">
                  <label for="joinPhone" class="form-label small fw-medium">M-Pesa Phone</label>
                  <input
                    id="joinPhone"
                    type="tel"
                    class="form-control"
                    name="phone"
                    [(ngModel)]="phone"
                    placeholder="0712345678"
                    required />
                </div>
              </div>
              <div class="row g-2 mb-4">
                <div class="col-sm-6">
                  <label for="joinEmail" class="form-label small fw-medium">Email</label>
                  <input
                    id="joinEmail"
                    type="email"
                    class="form-control"
                    name="email"
                    [(ngModel)]="email"
                    placeholder="you@example.com"
                    required />
                </div>
                <div class="col-sm-6">
                  <label for="joinPassword" class="form-label small fw-medium">
                    Password (8+ chars)
                  </label>
                  <input
                    id="joinPassword"
                    type="password"
                    class="form-control"
                    name="password"
                    [(ngModel)]="password"
                    required />
                </div>
              </div>
              <button type="submit" class="btn btn-primary w-100 py-2" [disabled]="busy()">
                {{ busy() ? 'Creating account & joining...' : 'Create Account &amp; Join Chama' }}
              </button>
            </form>
          }
        </div>
      </main>
    </div>
  `,
  styles: `
    .join-page {
      background-color: #fbfcfd;
    }

    .join-nav {
      background-color: #171721;
    }

    .nav-apk-pill {
      border-radius: 999px;
      background-color: rgb(156 180 232 / 20%);
      color: #ededf3;
      border: 0;
    }

    .night-card {
      background-color: #171721;
      border-radius: 1.25rem;
    }

    .eyebrow-dark {
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      color: #9cb4e8;
      font-weight: 500;
    }

    .eyebrow-light {
      font-size: 0.72rem;
      letter-spacing: 0.08em;
      color: #554e7b;
      font-weight: 500;
    }

    .fog-copy {
      color: #c3c3cc;
    }

    .meta-pill {
      display: inline-block;
      padding: 0.35rem 0.85rem;
      border-radius: 999px;
      background-color: #1e1e2a;
      color: #ededf3;
      font-size: 0.8rem;
    }

    .lavender-card {
      background-color: #edecfb;
      border-radius: 1rem;
    }

    .web-card {
      border-radius: 1rem;
      box-shadow: 0 2px 18px rgb(23 23 33 / 5%);
    }

    .google-btn-host {
      min-height: 44px;
    }
  `,
})
export class JoinInvitePage implements AfterViewInit {
  protected readonly auth = inject(AuthService);
  private readonly gsi = inject(GoogleGsiService);
  private readonly api = inject(HazinaApiService);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly googleBtnHost = viewChild<ElementRef<HTMLDivElement>>('googleBtnHost');

  protected readonly apkUrl = environment.androidApkUrl;
  protected readonly inviteCode = signal('');
  protected readonly loadingPreview = signal(true);
  protected readonly preview = signal<InvitePreview | null>(null);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');

  protected preferredChannel: 'WHATSAPP' | 'SMS' = 'WHATSAPP';
  protected fullName = '';
  protected phone = '';
  protected email = '';
  protected password = '';

  constructor() {
    const code = (this.route.snapshot.paramMap.get('code') ?? '').trim().toUpperCase();
    this.inviteCode.set(code);
    void this.fetchPreview(code);
  }

  ngAfterViewInit(): void {
    const el = this.googleBtnHost()?.nativeElement;
    if (!el) return;
    this.gsi.renderButton(el, {
      text: 'continue_with',
      onCredential: idToken => void this.joinWithGoogle(idToken),
    });
  }

  private async fetchPreview(code: string): Promise<void> {
    if (!code) {
      this.loadingPreview.set(false);
      return;
    }
    try {
      const data = await firstValueFrom(
        this.http.get<InvitePreview>(
          `${resolveHazinaApiUrl()}/groups/invite-preview/${encodeURIComponent(code)}`
        )
      );
      this.preview.set(data);
    } catch {
      this.preview.set(null);
    } finally {
      this.loadingPreview.set(false);
    }
  }

  private async joinWithGoogle(idToken: string): Promise<void> {
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.signInWithGoogle({
        idToken,
        inviteCode: this.inviteCode(),
      });
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Could not join via Google. Please verify the invite code.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async acceptWhileSignedIn(): Promise<void> {
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      await this.api.joinGroup(this.inviteCode());
      await this.auth.refreshProfile();
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Could not join this Chama — verify the invite code is still active.');
    } finally {
      this.busy.set(false);
    }
  }

  protected async registerAndJoin(): Promise<void> {
    this.busy.set(true);
    this.errorMessage.set('');
    try {
      await this.auth.register({
        fullName: this.fullName.trim(),
        email: this.email.trim(),
        phone: this.phone.trim(),
        password: this.password,
        inviteCode: this.inviteCode(),
      });
      await this.router.navigate(['/dashboard']);
    } catch {
      this.errorMessage.set('Could not create account — check phone (07XXXXXXXX) and email.');
    } finally {
      this.busy.set(false);
    }
  }
}
