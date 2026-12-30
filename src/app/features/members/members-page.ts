import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type {
  CustomRolePermission,
  CustomRoleRecord,
  GroupRole,
  InviteRecord,
  MemberRecord,
} from '../../shared/models/api.models';

@Component({
  selector: 'app-members-page',
  imports: [FormsModule, DatePipe, RouterLink, MoneyDisplay],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Members &amp; Segregated Role Governance</h1>
        <p class="text-muted small mb-0">
          Chairman, Assistant Chairman, Treasurer, Secretary, Assistant Secretary, and Members with
          segregated permissions.
        </p>
      </div>

      <div class="d-flex flex-wrap gap-2">
        @if (auth.isChair()) {
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm"
            (click)="showCustomRoleModal.set(true)">
            <i class="bi bi-shield-plus me-1" aria-hidden="true"></i>New Custom Role
          </button>
          <button type="button" class="btn btn-primary btn-sm" (click)="showManualModal.set(true)">
            <i class="bi bi-telephone-plus me-1" aria-hidden="true"></i>Pre-Onboard by Phone
          </button>
        }
        @if (auth.canInviteMembers()) {
          <button
            type="button"
            class="btn btn-outline-primary btn-sm"
            (click)="showInviteModal.set(true)">
            <i class="bi bi-person-plus-fill me-1" aria-hidden="true"></i>Generate Invite Code
          </button>
        }
      </div>
    </div>

    <div class="card border-0 shadow-sm mb-4">
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light small">
              <tr>
                <th class="ps-3">Member</th>
                <th>Segregated Role</th>
                <th class="text-end">Savings (3000)</th>
                <th class="text-end">Merry-Go-Round / Kitty (3100)</th>
                @if (auth.enableLoans()) {
                  <th class="text-end">Active Loan (1100)</th>
                }
                <th class="text-end pe-3">Statement</th>
              </tr>
            </thead>
            <tbody>
              @for (m of members(); track m.id) {
                <tr>
                  <td class="ps-3">
                    <div class="fw-semibold">
                      {{ m.user.fullName }}
                      @if (m.user.isPlaceholder) {
                        <span class="badge text-bg-warning ms-1">Awaiting Sign-Up</span>
                      }
                    </div>
                    <div class="text-muted small">{{ m.user.phone }} · {{ m.user.email }}</div>
                  </td>
                  <td>
                    @if (auth.isChair()) {
                      <div class="d-flex align-items-center gap-2">
                        <label [for]="'roleSelect-' + m.id" class="visually-hidden">
                          Role for {{ m.user.fullName }}
                        </label>
                        <select
                          [id]="'roleSelect-' + m.id"
                          class="form-select form-select-sm"
                          style="width: 145px"
                          [ngModel]="m.role"
                          (ngModelChange)="changeRole(m, $event, false)">
                          <option value="CHAIR">CHAIR</option>
                          <option value="TREASURER">TREASURER</option>
                          <option value="SECRETARY">SECRETARY</option>
                          <option value="MEMBER">MEMBER</option>
                        </select>
                        @if (m.role === 'CHAIR' || m.role === 'SECRETARY') {
                          <div class="form-check mb-0 small">
                            <input
                              [id]="'asstCheck-' + m.id"
                              class="form-check-input"
                              type="checkbox"
                              [checked]="m.isAssistant"
                              (change)="changeRole(m, m.role, !m.isAssistant)" />
                            <label [for]="'asstCheck-' + m.id" class="form-check-label">
                              Asst
                            </label>
                          </div>
                        }
                        @if (customRoles().length > 0) {
                          <select
                            [id]="'customRoleSelect-' + m.id"
                            class="form-select form-select-sm"
                            style="width: 145px"
                            [ngModel]="m.customRoleId ?? ''"
                            (ngModelChange)="assignCustomRole(m, $event)">
                            <option value="">No Custom Role</option>
                            @for (cr of customRoles(); track cr.id) {
                              <option [value]="cr.id">{{ cr.name }}</option>
                            }
                          </select>
                        }
                      </div>
                    } @else {
                      <span class="badge text-bg-secondary">
                        {{ m.roleLabel ?? (m.isAssistant ? 'Assistant ' + m.role : m.role) }}
                      </span>
                    }
                  </td>
                  <td class="text-end fw-semibold">
                    <app-money-display [amount]="m.balances.savings" />
                  </td>
                  <td class="text-end">
                    <app-money-display [amount]="m.balances.welfare" />
                  </td>
                  @if (auth.enableLoans()) {
                    <td class="text-end text-warning-emphasis fw-semibold">
                      <app-money-display [amount]="m.balances.loanPrincipal" />
                    </td>
                  }
                  <td class="text-end pe-3">
                    <div class="d-inline-flex align-items-center gap-1">
                      <a
                        [routerLink]="['/reports']"
                        [queryParams]="{ member: m.id }"
                        class="btn btn-sm btn-outline-secondary">
                        Statement
                      </a>
                      @if (auth.isChair() && m.userId !== auth.user()?.id) {
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-danger"
                          [disabled]="saving()"
                          (click)="removeMemberFromChama(m)">
                          Remove
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>

    @if (auth.isChair() && customRoles().length > 0) {
      <div class="card border-0 shadow-sm mb-4">
        <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <h2 class="h6 fw-bold mb-0">Custom Chama Roles ({{ customRoles().length }})</h2>
        </div>
        <div class="card-body">
          <div class="d-flex flex-wrap gap-2">
            @for (cr of customRoles(); track cr.id) {
              <div class="border rounded-3 px-3 py-2 d-flex align-items-center gap-2 small">
                <div>
                  <div class="fw-bold">{{ cr.name }}</div>
                  <div class="text-muted">{{ cr.permissions.join(' · ') }}</div>
                </div>
                <button
                  type="button"
                  class="btn btn-sm btn-link text-danger p-0"
                  (click)="deleteCustomRole(cr)">
                  Delete
                </button>
              </div>
            }
          </div>
        </div>
      </div>
    }

    @if (showCustomRoleModal()) {
      <div
        class="modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customRoleModalTitle">
        <div class="card shadow-lg border-0" style="max-width: 440px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="customRoleModalTitle" class="h6 fw-bold mb-0">Create Custom Role</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showCustomRoleModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitCustomRole()">
              <div class="mb-3">
                <label for="customRoleNameInput" class="form-label fw-semibold">Role Name</label>
                <input
                  id="customRoleNameInput"
                  type="text"
                  class="form-control"
                  name="customRoleName"
                  [(ngModel)]="customRoleName"
                  placeholder="e.g. Group Leader"
                  required />
              </div>
              <div class="mb-3">
                <div class="form-label fw-semibold small">Permissions</div>
                @for (perm of allPermissions; track perm.code) {
                  <div class="form-check">
                    <input
                      [id]="'perm-' + perm.code"
                      class="form-check-input"
                      type="checkbox"
                      [checked]="selectedPermissions.includes(perm.code)"
                      (change)="togglePermission(perm.code)" />
                    <label [for]="'perm-' + perm.code" class="form-check-label small">
                      {{ perm.label }}
                    </label>
                  </div>
                }
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="saving()">
                Save Custom Role
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    @if (auth.canInviteMembers() && invites().length > 0) {
      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white py-3">
          <h2 class="h6 fw-bold mb-0">Issued Phone Invitations</h2>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-sm align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">Phone</th>
                  <th>Name</th>
                  <th>Assigned Role</th>
                  <th>Invite Code</th>
                  <th class="pe-3">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (inv of invites(); track inv.id) {
                  <tr>
                    <td class="ps-3">{{ inv.phone }}</td>
                    <td>{{ inv.invitedName ?? '—' }}</td>
                    <td>
                      <span class="badge text-bg-light border">{{ inv.role }}</span>
                    </td>
                    <td>
                      <code>{{ inv.code }}</code>
                    </td>
                    <td class="pe-3">
                      @if (inv.acceptedAt) {
                        <span class="text-success"
                          >Accepted ({{ inv.acceptedAt | date: 'shortDate' }})</span
                        >
                      } @else {
                        <span class="text-warning-emphasis">Pending</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    }

    @if (showManualModal()) {
      <div
        class="modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="manualMemberTitle">
        <div class="card shadow-lg border-0" style="max-width: 440px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="manualMemberTitle" class="h6 fw-bold mb-0">Pre-Onboard Member by Phone</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showManualModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <p class="small text-muted">
              Adds the member and their role immediately. When they register with this phone number,
              their Chama profile links automatically.
            </p>
            <form (ngSubmit)="submitManualMember()">
              <div class="mb-3">
                <label for="manualNameInput" class="form-label fw-semibold">Full Name</label>
                <input
                  id="manualNameInput"
                  type="text"
                  class="form-control"
                  name="manualName"
                  [(ngModel)]="manualName"
                  placeholder="e.g. Brian Mwangi"
                  required />
              </div>
              <div class="mb-3">
                <label for="manualPhoneInput" class="form-label fw-semibold">Kenyan Phone</label>
                <input
                  id="manualPhoneInput"
                  type="tel"
                  class="form-control"
                  name="manualPhone"
                  [(ngModel)]="manualPhone"
                  placeholder="0712345678"
                  required />
              </div>
              <div class="mb-3">
                <label for="manualRoleSelect" class="form-label fw-semibold">Role</label>
                <select
                  id="manualRoleSelect"
                  class="form-select"
                  name="manualRole"
                  [(ngModel)]="manualRole">
                  <option value="MEMBER">MEMBER</option>
                  <option value="TREASURER">TREASURER</option>
                  <option value="SECRETARY">SECRETARY</option>
                  <option value="CHAIR">CHAIR</option>
                </select>
              </div>
              @if (manualRole === 'CHAIR' || manualRole === 'SECRETARY') {
                <div class="form-check form-switch mb-3">
                  <input
                    id="manualAsstSwitch"
                    class="form-check-input"
                    type="checkbox"
                    name="manualAssistant"
                    [(ngModel)]="manualAssistant" />
                  <label for="manualAsstSwitch" class="form-check-label small">
                    Assign as Assistant {{ manualRole }}
                  </label>
                </div>
              }
              <button type="submit" class="btn btn-primary w-100" [disabled]="saving()">
                Add Member
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    @if (showInviteModal()) {
      <div
        class="modal-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="inviteMemberTitle">
        <div class="card shadow-lg border-0" style="max-width: 440px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="inviteMemberTitle" class="h6 fw-bold mb-0">Generate Member Invite Code</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showInviteModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitInvite()">
              <div class="mb-3">
                <label for="inviteNameInput" class="form-label fw-semibold">Member Name</label>
                <input
                  id="inviteNameInput"
                  type="text"
                  class="form-control"
                  name="invitedName"
                  [(ngModel)]="inviteName"
                  placeholder="e.g. Zawadi Mutiso" />
              </div>
              <div class="mb-3">
                <label for="invitePhoneInput" class="form-label fw-semibold">Kenyan Phone</label>
                <input
                  id="invitePhoneInput"
                  type="tel"
                  class="form-control"
                  name="phone"
                  [(ngModel)]="invitePhone"
                  placeholder="0712345678"
                  required />
              </div>
              <div class="mb-3">
                <label for="inviteRoleSelect" class="form-label fw-semibold">Role</label>
                <select
                  id="inviteRoleSelect"
                  class="form-select"
                  name="role"
                  [(ngModel)]="inviteRole">
                  <option value="MEMBER">MEMBER</option>
                  @if (auth.isChair()) {
                    <option value="SECRETARY">SECRETARY</option>
                    <option value="TREASURER">TREASURER</option>
                    <option value="CHAIR">CHAIR</option>
                  }
                </select>
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="saving()">
                Generate Invite Code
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
  `,
})
export class MembersPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);

  protected readonly members = signal<MemberRecord[]>([]);
  protected readonly customRoles = signal<CustomRoleRecord[]>([]);
  protected readonly invites = signal<InviteRecord[]>([]);
  protected readonly showInviteModal = signal(false);
  protected readonly showManualModal = signal(false);
  protected readonly showCustomRoleModal = signal(false);
  protected readonly saving = signal(false);

  protected customRoleName = '';
  protected selectedPermissions: CustomRolePermission[] = ['MANAGE_FINANCES', 'RECORD_MEETINGS'];
  protected readonly allPermissions: { code: CustomRolePermission; label: string }[] = [
    { code: 'MANAGE_CHAMA', label: 'Manage Chama & Rules' },
    { code: 'MANAGE_MEMBERS', label: 'Manage Members' },
    { code: 'MANAGE_FINANCES', label: 'Treasurer / Finances' },
    { code: 'RECORD_MEETINGS', label: 'Secretary / Meetings' },
  ];

  protected inviteName = '';
  protected invitePhone = '';
  protected inviteRole: GroupRole = 'MEMBER';

  protected manualName = '';
  protected manualPhone = '';
  protected manualRole: GroupRole = 'MEMBER';
  protected manualAssistant = false;

  constructor() {
    effect(() => {
      const groupId = this.auth.activeGroupId();
      if (groupId) {
        void this.loadAll(groupId);
      }
    });
  }

  protected async changeRole(
    member: MemberRecord,
    role: GroupRole,
    isAssistant: boolean
  ): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      const validAsst = (role === 'CHAIR' || role === 'SECRETARY') && isAssistant;
      await this.api.updateMemberRole(groupId, member.id, role, validAsst);
      this.toasts.show(
        `Updated ${member.user.fullName} to ${validAsst ? 'Assistant ' + role : role}`
      );
      await this.loadAll(groupId);
    } catch {
      this.toasts.show('Could not update role (at least one Chair must remain)', 'danger');
      await this.loadAll(groupId);
    }
  }

  protected async removeMemberFromChama(member: MemberRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.saving.set(true);
    try {
      await this.api.removeMember(groupId, member.id);
      this.toasts.show(`Removed ${member.user.fullName} from Chama`);
      await this.loadAll(groupId);
    } catch {
      this.toasts.show(
        'Could not remove member (check active loan or Chair requirement)',
        'danger'
      );
    } finally {
      this.saving.set(false);
    }
  }

  protected async submitManualMember(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId || !this.manualName.trim() || !this.manualPhone.trim()) return;
    this.saving.set(true);
    try {
      const validAsst =
        (this.manualRole === 'CHAIR' || this.manualRole === 'SECRETARY') && this.manualAssistant;
      await this.api.manualAddMember(groupId, {
        fullName: this.manualName.trim(),
        phone: this.manualPhone.trim(),
        role: this.manualRole,
        isAssistant: validAsst,
      });
      this.showManualModal.set(false);
      this.manualName = '';
      this.manualPhone = '';
      this.toasts.show('Member pre-onboarded by phone!');
      await this.loadAll(groupId);
    } catch {
      this.toasts.show('Failed to pre-onboard member — check phone format', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  protected async submitInvite(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId || !this.invitePhone.trim()) return;
    this.saving.set(true);
    try {
      const created = await this.api.createInvite(groupId, {
        phone: this.invitePhone.trim(),
        ...(this.inviteName.trim() ? { invitedName: this.inviteName.trim() } : {}),
        role: this.inviteRole,
      });
      this.showInviteModal.set(false);
      this.inviteName = '';
      this.invitePhone = '';
      this.toasts.show(`Invite code generated: ${created.code}`);
      await this.loadAll(groupId);
    } catch {
      this.toasts.show('Failed to create invitation — check phone number', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  protected togglePermission(code: CustomRolePermission): void {
    if (this.selectedPermissions.includes(code)) {
      this.selectedPermissions = this.selectedPermissions.filter(p => p !== code);
    } else {
      this.selectedPermissions = [...this.selectedPermissions, code];
    }
  }

  protected async submitCustomRole(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId || !this.customRoleName.trim() || this.selectedPermissions.length === 0) return;
    this.saving.set(true);
    try {
      await this.api.createCustomRole(groupId, {
        name: this.customRoleName.trim(),
        permissions: this.selectedPermissions,
      });
      this.showCustomRoleModal.set(false);
      this.customRoleName = '';
      this.toasts.show('Custom role created!');
      await this.loadAll(groupId);
    } catch {
      this.toasts.show('Could not create custom role', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  protected async deleteCustomRole(cr: CustomRoleRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.deleteCustomRole(groupId, cr.id);
      this.toasts.show(`Deleted custom role "${cr.name}"`);
      await this.loadAll(groupId);
    } catch {
      this.toasts.show('Could not delete custom role', 'danger');
    }
  }

  protected async assignCustomRole(member: MemberRecord, customRoleId: string): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.updateMemberRole(
        groupId,
        member.id,
        member.role,
        member.isAssistant ?? false,
        member.extraRoles,
        customRoleId || null
      );
      this.toasts.show(`Updated custom role for ${member.user.fullName}`);
      await this.loadAll(groupId);
    } catch {
      this.toasts.show('Could not assign custom role', 'danger');
    }
  }

  private async loadAll(groupId: string): Promise<void> {
    const [members, customRoles] = await Promise.all([
      this.api.listMembers(groupId),
      this.api.listCustomRoles(groupId).catch(() => []),
    ]);
    this.members.set(members);
    this.customRoles.set(customRoles);
    if (this.auth.canInviteMembers()) {
      try {
        const invites = await this.api.listInvites(groupId);
        this.invites.set(invites);
      } catch {
        this.invites.set([]);
      }
    }
  }
}
