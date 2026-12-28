import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type {
  ContributionRuleRecord,
  GroupRole,
  MemberRecord,
  RuleFrequency,
} from '../../shared/models/api.models';

interface DraftRule {
  name: string;
  amount: string;
  frequency: RuleFrequency;
  isMandatory: boolean;
  isMerryGoRound: boolean;
  specialOccasions: { occasionTitle: string }[];
}

interface DraftMember {
  fullName: string;
  phone: string;
  role: GroupRole;
  isAssistant: boolean;
}

@Component({
  selector: 'app-setup-page',
  imports: [FormsModule, MoneyDisplay],
  template: `
    <div class="mx-auto" style="max-width: 820px">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 class="h3 fw-bold mb-1">
            {{ isCreateMode() ? 'Set Up a New Chama' : 'Chama Rules &amp; Settings' }}
          </h1>
          <p class="text-muted small mb-0">
            Configure your Chama name, contribution schedule, optional loan rules, and member roles
            in one simple page.
          </p>
        </div>

        @if (!isCreateMode()) {
          <button
            type="button"
            class="btn btn-outline-primary btn-sm"
            (click)="switchToCreateNew()">
            <i class="bi bi-plus-circle me-1" aria-hidden="true"></i>Set Up Another Chama
          </button>
        }
      </div>

      <!-- 1. Chama Identity -->
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body p-4">
          <h2 class="h6 fw-bold mb-3">1. Chama Identity</h2>
          <div class="row g-3">
            <div class="col-md-6">
              <label for="setupChamaName" class="form-label fw-semibold">Chama / Group Name</label>
              <input
                id="setupChamaName"
                type="text"
                class="form-control"
                name="chamaName"
                [(ngModel)]="chamaName"
                placeholder="e.g. Wamuyu Cousins Chama"
                required />
            </div>
            <div class="col-md-6">
              <label for="setupChamaDesc" class="form-label fw-semibold">
                Short Purpose <span class="text-muted fw-normal">(optional)</span>
              </label>
              <input
                id="setupChamaDesc"
                type="text"
                class="form-control"
                name="chamaDesc"
                [(ngModel)]="chamaDescription"
                placeholder="Monthly cousins merry-go-round &amp; weekly kitty" />
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Contributions & Schedule -->
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 class="h6 fw-bold mb-0">2. Contributions &amp; Period Schedule</h2>
              <small class="text-muted">
                Add weekly, bi-weekly, monthly, or one-off pots (mandatory for all or opt-in).
              </small>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-outline-primary"
              (click)="showRuleModal.set(true)">
              <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Add Contribution
            </button>
          </div>

          @if (isCreateMode()) {
            <div class="d-flex flex-column gap-2">
              @for (r of draftRules(); track $index) {
                <div
                  class="border rounded-3 p-3 d-flex justify-content-between align-items-center bg-light">
                  <div>
                    <div class="fw-bold">{{ r.name }}</div>
                    <div class="small text-muted">
                      KES {{ r.amount }} · {{ r.frequency }} ·
                      {{ r.isMandatory ? 'Mandatory for All' : 'Optional (Members Opt-In)' }}
                      @if (r.isMerryGoRound) {
                        · <span class="text-warning-emphasis fw-semibold">Merry-Go-Round</span>
                      }
                      @if (r.specialOccasions.length > 0) {
                        · {{ r.specialOccasions.length }} Special Occasion round(s)
                      }
                    </div>
                  </div>
                  @if (draftRules().length > 1) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-danger"
                      [attr.aria-label]="'Remove ' + r.name"
                      (click)="removeDraftRule($index)">
                      <i class="bi bi-trash" aria-hidden="true"></i>
                    </button>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="d-flex flex-column gap-2">
              @for (rule of liveRules(); track rule.id) {
                <div
                  class="border rounded-3 p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <div class="fw-bold">
                      {{ rule.name }}
                      <span class="badge text-bg-light border ms-1">{{ rule.frequency }}</span>
                      <span
                        class="badge ms-1"
                        [class.text-bg-primary]="rule.isMandatory"
                        [class.text-bg-warning]="!rule.isMandatory">
                        {{ rule.isMandatory ? 'Mandatory' : 'Optional Opt-In' }}
                      </span>
                      @if (rule.isMerryGoRound) {
                        <span class="badge text-bg-secondary ms-1">Merry-Go-Round</span>
                      }
                    </div>
                    <div class="small text-muted mt-1">
                      <app-money-display [amount]="rule.amount" /> per member ·
                      {{ rule.potSummary.participantCount }} participating
                    </div>
                  </div>

                  @if (!rule.isMandatory) {
                    <div class="form-check form-switch mb-0">
                      <input
                        [id]="'lockOptIn-' + rule.id"
                        class="form-check-input"
                        type="checkbox"
                        [checked]="rule.isOptInLocked"
                        (change)="toggleRuleLock(rule)" />
                      <label [for]="'lockOptIn-' + rule.id" class="form-check-label small">
                        Lock cycle opt-in
                      </label>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- 3. Loans Policy Toggle -->
      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <h2 class="h6 fw-bold mb-0">3. Chama Loans Policy</h2>
              <small class="text-muted">
                {{
                  enableLoans
                    ? 'Loans are enabled — set interest rate and borrowing limits below.'
                    : 'Loans are turned OFF — loan pages are hidden for members (can be turned on anytime).'
                }}
              </small>
            </div>
            <div class="form-check form-switch fs-5 mb-0">
              <input
                id="setupEnableLoansSwitch"
                class="form-check-input"
                type="checkbox"
                name="enableLoans"
                [(ngModel)]="enableLoans" />
              <label for="setupEnableLoansSwitch" class="visually-hidden">Offer Loans</label>
            </div>
          </div>

          @if (enableLoans) {
            <hr />
            <div class="row g-3">
              <div class="col-sm-6 col-md-3">
                <label for="setupLoanInterest" class="form-label small fw-semibold">
                  Interest Rate (%)
                </label>
                <input
                  id="setupLoanInterest"
                  type="number"
                  class="form-control"
                  name="loanInterest"
                  [(ngModel)]="loanInterestRate" />
              </div>
              <div class="col-sm-6 col-md-3">
                <label for="setupLoanType" class="form-label small fw-semibold">
                  Interest Type
                </label>
                <select
                  id="setupLoanType"
                  class="form-select"
                  name="loanInterestType"
                  [(ngModel)]="loanInterestType">
                  <option value="FLAT">Flat Rate</option>
                  <option value="REDUCING_BALANCE">Reducing Balance</option>
                </select>
              </div>
              <div class="col-sm-6 col-md-3">
                <label for="setupLoanMultiplier" class="form-label small fw-semibold">
                  Max Multiplier (x Savings)
                </label>
                <input
                  id="setupLoanMultiplier"
                  type="number"
                  class="form-control"
                  name="maxLoanMultiplier"
                  [(ngModel)]="maxLoanMultiplier" />
              </div>
              <div class="col-sm-6 col-md-3">
                <label for="setupLoanCap" class="form-label small fw-semibold">
                  Max Loan Cap (KES)
                </label>
                <input
                  id="setupLoanCap"
                  type="number"
                  class="form-control"
                  name="maxLoanAmount"
                  [(ngModel)]="maxLoanAmount"
                  placeholder="Optional cap" />
              </div>
            </div>
          }
        </div>
      </div>

      <!-- 4. Add Members & Share Invite Link -->
      <div class="card border-0 shadow-sm mb-4">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h2 class="h6 fw-bold mb-0">4. Members, Segregated Roles &amp; Invite Link</h2>
              <small class="text-muted">
                Pre-onboard members by phone (auto-linked when they register) or share your invite
                link.
              </small>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-outline-primary"
              (click)="showMemberModal.set(true)">
              <i class="bi bi-person-plus me-1" aria-hidden="true"></i>Add Member by Phone
            </button>
          </div>

          <div
            class="alert alert-primary d-flex flex-wrap justify-content-between align-items-center gap-2 py-2 mb-3">
            <div class="small">
              <i class="bi bi-link-45deg me-1" aria-hidden="true"></i>
              @if (!isCreateMode() && inviteCode()) {
                <strong>Invite Code: {{ inviteCode() }}</strong> ·
                <code>https://hazina.app/join/{{ inviteCode() }}</code>
              } @else {
                An invite code and shareable join link will be generated automatically upon launch.
              }
            </div>
            @if (!isCreateMode() && inviteCode()) {
              <button type="button" class="btn btn-sm btn-primary" (click)="copyInviteLink()">
                Copy Invite Link
              </button>
            }
          </div>

          @if (isCreateMode() && draftMembers().length > 0) {
            <div class="d-flex flex-column gap-2">
              @for (m of draftMembers(); track $index) {
                <div
                  class="border rounded-3 px-3 py-2 d-flex justify-content-between align-items-center small">
                  <span>
                    <strong>{{ m.fullName }}</strong> ({{ m.phone }}) ·
                    <span class="badge text-bg-secondary">
                      {{ m.isAssistant ? 'Assistant ' + m.role : m.role }}
                    </span>
                  </span>
                  <button
                    type="button"
                    class="btn btn-sm btn-link text-danger p-0"
                    (click)="removeDraftMember($index)">
                    Remove
                  </button>
                </div>
              }
            </div>
          } @else if (!isCreateMode() && liveMembers().length > 0) {
            <div class="table-responsive">
              <table class="table table-sm align-middle mb-0 small">
                <thead class="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Segregated Role</th>
                  </tr>
                </thead>
                <tbody>
                  @for (m of liveMembers(); track m.id) {
                    <tr>
                      <td class="fw-semibold">{{ m.user.fullName }}</td>
                      <td>{{ m.user.phone }}</td>
                      <td>
                        <span class="badge text-bg-secondary">
                          {{ m.roleLabel ?? (m.isAssistant ? 'Assistant ' + m.role : m.role) }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>

      <div class="d-flex justify-content-end mb-5">
        <button
          type="button"
          class="btn btn-primary px-4 py-2 fw-semibold"
          [disabled]="saving()"
          (click)="saveChama()">
          {{ saving() ? 'Saving...' : isCreateMode() ? 'Launch Chama' : 'Save Chama Settings' }}
        </button>
      </div>
    </div>

    <!-- Add Contribution Rule Modal -->
    @if (showRuleModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="addRuleTitle">
        <div class="card shadow-lg border-0" style="max-width: 480px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="addRuleTitle" class="h6 fw-bold mb-0">Add Contribution Rule</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showRuleModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitRule()">
              <div class="mb-3">
                <label for="ruleNameInput" class="form-label fw-semibold">Contribution Name</label>
                <input
                  id="ruleNameInput"
                  type="text"
                  class="form-control"
                  name="ruleName"
                  [(ngModel)]="ruleName"
                  placeholder="e.g. Monthly Cousins Merry-Go-Round"
                  required />
              </div>
              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label for="ruleAmountInput" class="form-label fw-semibold">Amount (KES)</label>
                  <input
                    id="ruleAmountInput"
                    type="number"
                    class="form-control"
                    name="ruleAmount"
                    [(ngModel)]="ruleAmount"
                    required />
                </div>
                <div class="col-6">
                  <label for="ruleFreqSelect" class="form-label fw-semibold">Frequency</label>
                  <select
                    id="ruleFreqSelect"
                    class="form-select"
                    name="ruleFreq"
                    [(ngModel)]="ruleFrequency">
                    <option value="WEEKLY">Weekly</option>
                    <option value="BIWEEKLY">Bi-Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                    <option value="ONE_OFF">One-Off</option>
                  </select>
                </div>
              </div>
              <div class="form-check form-switch mb-2">
                <input
                  id="ruleMandatoryCheck"
                  class="form-check-input"
                  type="checkbox"
                  name="ruleMandatory"
                  [(ngModel)]="ruleMandatory" />
                <label for="ruleMandatoryCheck" class="form-check-label small">
                  Mandatory for all members (turn off for cycle Opt-In)
                </label>
              </div>
              <div class="form-check form-switch mb-3">
                <input
                  id="ruleMgrCheck"
                  class="form-check-input"
                  type="checkbox"
                  name="ruleMgr"
                  [(ngModel)]="ruleMerryGoRound" />
                <label for="ruleMgrCheck" class="form-check-label small">
                  Run as Merry-Go-Round rotational payout
                </label>
              </div>

              @if (ruleMerryGoRound) {
                <div class="mb-3">
                  <label for="ruleOccasionInput" class="form-label small fw-semibold">
                    Special Occasion Rounds (comma-separated, optional)
                  </label>
                  <input
                    id="ruleOccasionInput"
                    type="text"
                    class="form-control form-control-sm"
                    name="ruleOccasions"
                    [(ngModel)]="ruleOccasionsText"
                    placeholder="e.g. End-of-Year Party, Cousin Child Education Fund" />
                </div>
              }

              <button type="submit" class="btn btn-primary w-100" [disabled]="saving()">
                Save Rule
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    <!-- Add Member by Phone Modal -->
    @if (showMemberModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="addMemTitle">
        <div class="card shadow-lg border-0" style="max-width: 440px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="addMemTitle" class="h6 fw-bold mb-0">Pre-Onboard Member by Phone</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showMemberModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitMember()">
              <div class="mb-3">
                <label for="memFullNameInput" class="form-label fw-semibold">Full Name</label>
                <input
                  id="memFullNameInput"
                  type="text"
                  class="form-control"
                  name="memFullName"
                  [(ngModel)]="memFullName"
                  placeholder="e.g. Brian Mwangi"
                  required />
              </div>
              <div class="mb-3">
                <label for="memPhoneInput" class="form-label fw-semibold">Kenyan Phone</label>
                <input
                  id="memPhoneInput"
                  type="tel"
                  class="form-control"
                  name="memPhone"
                  [(ngModel)]="memPhone"
                  placeholder="0712345678"
                  required />
              </div>
              <div class="mb-3">
                <label for="memRoleSelect" class="form-label fw-semibold">Segregated Role</label>
                <select
                  id="memRoleSelect"
                  class="form-select"
                  name="memRole"
                  [(ngModel)]="memRole"
                  (ngModelChange)="onMemRoleChange($event)">
                  <option value="MEMBER">MEMBER</option>
                  <option value="TREASURER">TREASURER</option>
                  <option value="SECRETARY">SECRETARY</option>
                  <option value="CHAIR">CHAIR</option>
                </select>
              </div>
              @if (memRole === 'CHAIR' || memRole === 'SECRETARY') {
                <div class="form-check form-switch mb-3">
                  <input
                    id="memAssistantCheck"
                    class="form-check-input"
                    type="checkbox"
                    name="memAssistant"
                    [(ngModel)]="memAssistant" />
                  <label for="memAssistantCheck" class="form-check-label small">
                    Assign as Assistant {{ memRole }}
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
export class SetupPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly forceCreate = signal(false);
  protected readonly isCreateMode = computed(
    () => this.forceCreate() || !this.auth.activeGroupId()
  );

  protected readonly liveRules = signal<ContributionRuleRecord[]>([]);
  protected readonly liveMembers = signal<MemberRecord[]>([]);
  protected readonly inviteCode = signal('');
  protected readonly saving = signal(false);
  protected readonly showRuleModal = signal(false);
  protected readonly showMemberModal = signal(false);

  protected chamaName = '';
  protected chamaDescription = '';
  protected enableLoans = false;
  protected loanInterestRate = 10;
  protected loanInterestType: 'FLAT' | 'REDUCING_BALANCE' = 'FLAT';
  protected maxLoanMultiplier = 3;
  protected maxLoanAmount: number | null = null;

  protected readonly draftRules = signal<DraftRule[]>([
    {
      name: 'Monthly Merry-Go-Round',
      amount: '1000.00',
      frequency: 'MONTHLY',
      isMandatory: false,
      isMerryGoRound: true,
      specialOccasions: [],
    },
    {
      name: 'Weekly Kitty',
      amount: '50.00',
      frequency: 'WEEKLY',
      isMandatory: true,
      isMerryGoRound: false,
      specialOccasions: [],
    },
  ]);

  protected readonly draftMembers = signal<DraftMember[]>([]);

  protected ruleName = '';
  protected ruleAmount = 1000;
  protected ruleFrequency: RuleFrequency = 'MONTHLY';
  protected ruleMandatory = true;
  protected ruleMerryGoRound = false;
  protected ruleOccasionsText = '';

  protected memFullName = '';
  protected memPhone = '';
  protected memRole: GroupRole = 'MEMBER';
  protected memAssistant = false;

  constructor() {
    this.route.queryParamMap.subscribe(params => {
      this.forceCreate.set(params.get('mode') === 'new');
    });

    effect(() => {
      const groupId = this.auth.activeGroupId();
      const create = this.isCreateMode();
      if (!create && groupId) {
        void this.loadGroupForEdit(groupId);
      }
    });
  }

  protected switchToCreateNew(): void {
    this.chamaName = '';
    this.chamaDescription = '';
    this.enableLoans = false;
    void this.router.navigate(['/setup'], { queryParams: { mode: 'new' } });
  }

  protected onMemRoleChange(next: GroupRole): void {
    if (next !== 'CHAIR' && next !== 'SECRETARY') {
      this.memAssistant = false;
    }
  }

  protected removeDraftRule(idx: number): void {
    this.draftRules.update(list => list.filter((_, i) => i !== idx));
  }

  protected removeDraftMember(idx: number): void {
    this.draftMembers.update(list => list.filter((_, i) => i !== idx));
  }

  protected async toggleRuleLock(rule: ContributionRuleRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.updateRule(groupId, rule.id, { isOptInLocked: !rule.isOptInLocked });
      this.toasts.show(
        !rule.isOptInLocked ? 'Locked cycle opt-in window' : 'Unlocked cycle opt-in window'
      );
      await this.loadGroupForEdit(groupId);
    } catch {
      this.toasts.show('Could not update rule lock', 'danger');
    }
  }

  protected async submitRule(): Promise<void> {
    if (!this.ruleName.trim() || this.ruleAmount <= 0) return;
    const occasions = this.ruleMerryGoRound
      ? this.ruleOccasionsText
          .split(',')
          .map(s => s.trim())
          .filter(s => s.length >= 2)
          .map(occasionTitle => ({ occasionTitle }))
      : [];

    if (this.isCreateMode()) {
      this.draftRules.update(list => [
        ...list,
        {
          name: this.ruleName.trim(),
          amount: Number(this.ruleAmount).toFixed(2),
          frequency: this.ruleFrequency,
          isMandatory: this.ruleMandatory,
          isMerryGoRound: this.ruleMerryGoRound,
          specialOccasions: occasions,
        },
      ]);
      this.showRuleModal.set(false);
      this.ruleName = '';
      this.ruleOccasionsText = '';
      return;
    }

    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.saving.set(true);
    try {
      await this.api.createRule(groupId, {
        name: this.ruleName.trim(),
        amount: Number(this.ruleAmount).toFixed(2),
        frequency: this.ruleFrequency,
        isMandatory: this.ruleMandatory,
        isMerryGoRound: this.ruleMerryGoRound,
        ...(occasions.length > 0 ? { specialOccasions: occasions } : {}),
      });
      this.showRuleModal.set(false);
      this.ruleName = '';
      this.ruleOccasionsText = '';
      this.toasts.show('Added contribution rule!');
      await this.loadGroupForEdit(groupId);
    } catch {
      this.toasts.show('Failed to add contribution rule', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  protected async submitMember(): Promise<void> {
    if (!this.memFullName.trim() || !this.memPhone.trim()) return;
    const assistant =
      (this.memRole === 'CHAIR' || this.memRole === 'SECRETARY') && this.memAssistant;

    if (this.isCreateMode()) {
      this.draftMembers.update(list => [
        ...list,
        {
          fullName: this.memFullName.trim(),
          phone: this.memPhone.trim(),
          role: this.memRole,
          isAssistant: assistant,
        },
      ]);
      this.showMemberModal.set(false);
      this.memFullName = '';
      this.memPhone = '';
      return;
    }

    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.saving.set(true);
    try {
      await this.api.manualAddMember(groupId, {
        fullName: this.memFullName.trim(),
        phone: this.memPhone.trim(),
        role: this.memRole,
        isAssistant: assistant,
      });
      this.showMemberModal.set(false);
      this.memFullName = '';
      this.memPhone = '';
      this.toasts.show('Member pre-onboarded by phone!');
      await this.loadGroupForEdit(groupId);
    } catch {
      this.toasts.show('Could not pre-onboard member — check phone format', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  protected async copyInviteLink(): Promise<void> {
    const code = this.inviteCode();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(
        `Join "${this.chamaName}" on Hazina! Code: ${code} (https://hazina.app/join/${code})`
      );
      this.toasts.show('Invite link copied to clipboard!');
    } catch {
      this.toasts.show(`Invite Code: ${code}`);
    }
  }

  protected async saveChama(): Promise<void> {
    if (this.chamaName.trim().length < 3) {
      this.toasts.show('Enter a Chama name (at least 3 characters)', 'danger');
      return;
    }

    this.saving.set(true);
    try {
      const cap =
        this.enableLoans && this.maxLoanAmount && this.maxLoanAmount > 0
          ? Number(this.maxLoanAmount).toFixed(2)
          : null;

      if (this.isCreateMode()) {
        const created = await this.api.createGroup({
          name: this.chamaName.trim(),
          ...(this.chamaDescription.trim() ? { description: this.chamaDescription.trim() } : {}),
          enableLoans: this.enableLoans,
          loanInterestRatePercent: Number(this.loanInterestRate),
          loanInterestType: this.loanInterestType,
          maxLoanMultiplier: Number(this.maxLoanMultiplier),
          maxLoanAmount: cap,
          rules: this.draftRules().map(r => ({
            name: r.name,
            amount: r.amount,
            frequency: r.frequency,
            isMandatory: r.isMandatory,
            isMerryGoRound: r.isMerryGoRound,
            ...(r.specialOccasions.length > 0 ? { specialOccasions: r.specialOccasions } : {}),
          })),
          ...(this.draftMembers().length > 0 ? { initialMembers: this.draftMembers() } : {}),
        });
        await this.auth.refreshProfile();
        this.auth.selectGroup(created.id);
        this.toasts.show(`Launched "${created.name}"! Invite Code: ${created.inviteCode}`);
        await this.router.navigate(['/dashboard']);
      } else {
        const groupId = this.auth.activeGroupId();
        if (!groupId) return;
        await this.api.updateGroupSettings(groupId, {
          name: this.chamaName.trim(),
          description: this.chamaDescription.trim() || null,
          enableLoans: this.enableLoans,
          loanInterestRatePercent: Number(this.loanInterestRate),
          loanInterestType: this.loanInterestType,
          maxLoanMultiplier: Number(this.maxLoanMultiplier),
          maxLoanAmount: cap,
        });
        await this.auth.refreshProfile();
        this.toasts.show('Chama settings updated!');
      }
    } catch {
      this.toasts.show('Failed to save Chama settings (CHAIR permission required)', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  private async loadGroupForEdit(groupId: string): Promise<void> {
    const [details, rules, members] = await Promise.all([
      this.api.getGroupDetails(groupId),
      this.api.listRules(groupId),
      this.api.listMembers(groupId),
    ]);
    this.chamaName = details.name;
    this.chamaDescription = details.description ?? '';
    this.enableLoans = details.enableLoans;
    this.loanInterestRate = Number(details.loanInterestRatePercent) || 10;
    this.loanInterestType = details.loanInterestType;
    this.maxLoanMultiplier = Number(details.maxLoanMultiplier) || 3;
    this.maxLoanAmount = details.maxLoanAmount ? Number(details.maxLoanAmount) : null;
    this.inviteCode.set(details.inviteCode);
    this.liveRules.set(rules);
    this.liveMembers.set(members);
  }
}
