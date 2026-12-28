import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { PrivacyService } from '../../core/services/privacy-service';
import { ToastService } from '../../core/services/toast-service';

@Component({
  selector: 'app-shell-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  template: `
    <div class="hazina-layout d-flex min-vh-100">
      <aside class="hazina-sidebar d-flex flex-column p-3 text-white">
        <div class="d-flex align-items-center gap-2 px-2 py-2 mb-3 border-bottom border-secondary">
          <div class="brand-badge d-flex align-items-center justify-content-center fw-bold">H</div>
          <div>
            <div class="fw-bold fs-5 lh-1">Hazina</div>
            <small class="text-white-50">Chama &amp; SACCO OS</small>
          </div>
        </div>

        <nav class="nav nav-pills flex-column gap-1 mb-auto" aria-label="Main navigation">
          <a
            routerLink="/dashboard"
            routerLinkActive="active"
            class="nav-link text-white d-flex align-items-center gap-2">
            <i class="bi bi-grid-1x2-fill" aria-hidden="true"></i>
            <span>Overview</span>
          </a>
          <a
            routerLink="/members"
            routerLinkActive="active"
            class="nav-link text-white d-flex align-items-center gap-2">
            <i class="bi bi-people-fill" aria-hidden="true"></i>
            <span>Members &amp; Roles</span>
          </a>
          <a
            routerLink="/contributions"
            routerLinkActive="active"
            class="nav-link text-white d-flex align-items-center gap-2">
            <i class="bi bi-phone-flip" aria-hidden="true"></i>
            <span>Contributions &amp; M-Pesa</span>
          </a>
          <a
            routerLink="/loans"
            routerLinkActive="active"
            class="nav-link text-white d-flex align-items-center gap-2">
            <i class="bi bi-cash-stack" aria-hidden="true"></i>
            <span>Loans &amp; Schedules</span>
          </a>
          <a
            routerLink="/ledger"
            routerLinkActive="active"
            class="nav-link text-white d-flex align-items-center gap-2">
            <i class="bi bi-journal-check" aria-hidden="true"></i>
            <span>Double-Entry Ledger</span>
          </a>
          <a
            routerLink="/reports"
            routerLinkActive="active"
            class="nav-link text-white d-flex align-items-center gap-2">
            <i class="bi bi-file-earmark-spreadsheet-fill" aria-hidden="true"></i>
            <span>Statements &amp; Reports</span>
          </a>
        </nav>

        <div class="mt-4 pt-3 border-top border-secondary small">
          @if (auth.user(); as currentUser) {
            <div class="fw-semibold text-truncate">{{ currentUser.fullName }}</div>
            <div class="text-white-50 text-truncate mb-2">{{ currentUser.phone }}</div>
          }
          <button
            type="button"
            class="btn btn-outline-light btn-sm w-100 d-flex align-items-center justify-content-center gap-2"
            (click)="auth.logout()">
            <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div class="flex-grow-1 d-flex flex-column bg-light">
        <header
          class="hazina-topbar bg-white border-bottom px-4 py-2 d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <label for="groupSwitcherSelect" class="visually-hidden">Active Chama Group</label>
            <select
              id="groupSwitcherSelect"
              class="form-select form-select-sm fw-semibold group-select"
              [ngModel]="auth.activeGroupId()"
              (ngModelChange)="onSwitchGroup($event)">
              @for (m of auth.memberships(); track m.groupId) {
                <option [ngValue]="m.groupId">{{ m.groupName }} ({{ m.role }})</option>
              }
            </select>

            @if (auth.activeMembership(); as active) {
              <span class="badge rounded-pill text-bg-success">{{ active.role }}</span>
              <span class="badge rounded-pill text-bg-light border text-secondary">
                Invite: {{ active.inviteCode }}
              </span>
            }

            <button
              type="button"
              class="btn btn-sm btn-outline-primary"
              (click)="showGroupModal.set(true)">
              <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>New / Join Chama
            </button>
          </div>

          <div class="d-flex align-items-center gap-2">
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-warning]="privacy.isBlurred()"
              [class.btn-outline-secondary]="!privacy.isBlurred()"
              (click)="privacy.toggle()"
              [attr.aria-pressed]="privacy.isBlurred()"
              aria-label="Toggle privacy blur for financial balances">
              <i
                class="bi me-1"
                [class.bi-eye-slash-fill]="privacy.isBlurred()"
                [class.bi-eye]="!privacy.isBlurred()"
                aria-hidden="true"></i>
              <span>{{ privacy.isBlurred() ? 'Privacy On' : 'Hide Balances' }}</span>
            </button>
          </div>
        </header>

        <main class="p-4 flex-grow-1">
          @if (auth.memberships().length === 0) {
            <div class="card shadow-sm border-0 mx-auto my-5" style="max-width: 560px">
              <div class="card-body p-4 text-center">
                <h2 class="h4 fw-bold mb-2">Welcome to Hazina</h2>
                <p class="text-muted mb-4">
                  Create a new Chama with an automatic double-entry Chart of Accounts, or join an
                  existing Chama with an invite code (demo code: <code>HZN-TWENDE</code>).
                </p>
                <button type="button" class="btn btn-primary" (click)="showGroupModal.set(true)">
                  Create or Join a Chama
                </button>
              </div>
            </div>
          } @else {
            <router-outlet />
          }
        </main>
      </div>
    </div>

    @if (showGroupModal()) {
      <div
        class="modal-backdrop-custom"
        role="dialog"
        aria-modal="true"
        aria-labelledby="groupModalTitle">
        <div class="card shadow-lg border-0 modal-card">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="groupModalTitle" class="h5 mb-0 fw-bold">Create or Join a Chama</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showGroupModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <div class="btn-group w-100 mb-3" role="group" aria-label="Group action mode">
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-primary]="modalMode() === 'join'"
                [class.btn-outline-primary]="modalMode() !== 'join'"
                (click)="modalMode.set('join')">
                Join via Invite Code
              </button>
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-primary]="modalMode() === 'create'"
                [class.btn-outline-primary]="modalMode() !== 'create'"
                (click)="modalMode.set('create')">
                Create New Chama
              </button>
            </div>

            @if (modalMode() === 'join') {
              <form (ngSubmit)="submitJoinGroup()">
                <div class="mb-3">
                  <label for="joinInviteInput" class="form-label fw-semibold">Invite Code</label>
                  <input
                    id="joinInviteInput"
                    type="text"
                    class="form-control"
                    name="inviteCode"
                    [(ngModel)]="joinCode"
                    placeholder="e.g. HZN-TWENDE"
                    required />
                </div>
                <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                  Join Chama
                </button>
              </form>
            } @else {
              <form (ngSubmit)="submitCreateGroup()">
                <div class="mb-3">
                  <label for="newChamaName" class="form-label fw-semibold">Chama Name</label>
                  <input
                    id="newChamaName"
                    type="text"
                    class="form-control"
                    name="name"
                    [(ngModel)]="newGroupName"
                    placeholder="e.g. Westlands Biashara SACCO"
                    required />
                </div>
                <div class="row g-2 mb-3">
                  <div class="col-6">
                    <label for="newChamaDues" class="form-label fw-semibold"
                      >Monthly Share (KES)</label
                    >
                    <input
                      id="newChamaDues"
                      type="number"
                      class="form-control"
                      name="contributionAmount"
                      [(ngModel)]="newGroupDues"
                      required />
                  </div>
                  <div class="col-6">
                    <label for="newChamaWelfare" class="form-label fw-semibold"
                      >Welfare (KES)</label
                    >
                    <input
                      id="newChamaWelfare"
                      type="number"
                      class="form-control"
                      name="welfareAmount"
                      [(ngModel)]="newGroupWelfare"
                      required />
                  </div>
                </div>
                <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                  Create Chama &amp; Provision Ledger
                </button>
              </form>
            }
          </div>
        </div>
      </div>
    }

    <div class="toast-stack position-fixed bottom-0 end-0 p-3">
      @for (t of toasts.toasts(); track t.id) {
        <div
          class="alert shadow-sm d-flex justify-content-between align-items-center mb-2 py-2 px-3"
          [class.alert-success]="t.kind === 'success'"
          [class.alert-danger]="t.kind === 'danger'"
          [class.alert-info]="t.kind === 'info'"
          role="status">
          <span>{{ t.message }}</span>
          <button
            type="button"
            class="btn-close ms-3"
            aria-label="Dismiss notification"
            (click)="toasts.dismiss(t.id)"></button>
        </div>
      }
    </div>
  `,
  styles: `
    .hazina-sidebar {
      width: 256px;
      min-width: 256px;
      background: linear-gradient(180deg, #0b3b36 0%, #0f172a 100%);
    }

    .brand-badge {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background-color: #14b8a6;
      color: #042f2e;
    }

    .hazina-sidebar .nav-link {
      border-radius: 8px;
      padding: 0.55rem 0.75rem;
      opacity: 0.86;
    }

    .hazina-sidebar .nav-link.active {
      background-color: rgb(20 184 166 / 22%);
      color: #5eead4 !important;
      font-weight: 600;
      opacity: 1;
    }

    .group-select {
      min-width: 240px;
    }

    .modal-backdrop-custom {
      position: fixed;
      inset: 0;
      background-color: rgb(15 23 42 / 55%);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1055;
      padding: 1rem;
    }

    .modal-card {
      width: 100%;
      max-width: 480px;
    }

    .toast-stack {
      z-index: 1080;
      min-width: 300px;
    }

    @media (width <= 991px) {
      .hazina-layout {
        flex-direction: column;
      }

      .hazina-sidebar {
        width: 100%;
        min-width: 100%;
      }
    }
  `,
})
export class ShellLayout {
  protected readonly auth = inject(AuthService);
  protected readonly privacy = inject(PrivacyService);
  protected readonly toasts = inject(ToastService);
  private readonly api = inject(HazinaApiService);
  private readonly router = inject(Router);

  protected readonly showGroupModal = signal(false);
  protected readonly modalMode = signal<'join' | 'create'>('join');
  protected readonly busy = signal(false);

  protected joinCode = '';
  protected newGroupName = '';
  protected newGroupDues = 5000;
  protected newGroupWelfare = 1000;

  protected onSwitchGroup(groupId: string): void {
    this.auth.selectGroup(groupId);
    const currentUrl = this.router.url;
    void this.router.navigateByUrl('/', { skipLocationChange: true }).then(() => {
      void this.router.navigateByUrl(currentUrl);
    });
  }

  protected async submitJoinGroup(): Promise<void> {
    if (!this.joinCode.trim()) return;
    this.busy.set(true);
    try {
      await this.api.joinGroup(this.joinCode.trim());
      await this.auth.refreshProfile();
      this.showGroupModal.set(false);
      this.joinCode = '';
      this.toasts.show('Successfully joined Chama!');
    } catch {
      this.toasts.show('Could not join Chama — verify the invite code', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async submitCreateGroup(): Promise<void> {
    if (!this.newGroupName.trim()) return;
    this.busy.set(true);
    try {
      await this.api.createGroup({
        name: this.newGroupName.trim(),
        contributionAmount: String(this.newGroupDues),
        welfareAmount: String(this.newGroupWelfare),
      });
      await this.auth.refreshProfile();
      this.showGroupModal.set(false);
      this.newGroupName = '';
      this.toasts.show('Chama created with Double-Entry Chart of Accounts!');
    } catch {
      this.toasts.show('Failed to create Chama', 'danger');
    } finally {
      this.busy.set(false);
    }
  }
}
