import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type {
  CollectionChannelType,
  ContributionRuleRecord,
  CustomIntervalUnit,
  GroupRole,
  MemberRecord,
  RuleFrequency,
} from '../../shared/models/api.models';

interface DraftRule {
  name: string;
  amount: string;
  frequency: RuleFrequency;
  frequencyLabel: string;
  customIntervalCount: number | null;
  customIntervalUnit: CustomIntervalUnit | null;
  dueDayOfMonth: number | null;
  gracePeriodDays: number;
  lateFineAmount: string;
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
    @if (!isCreateMode() && !auth.isChair()) {
      <div class="card setup-card mx-auto my-5" style="max-width: 560px">
        <div class="card-body p-4 text-center">
          <h1 class="h5 fw-bold mb-2">Chairman Access Only</h1>
          <p class="text-muted small mb-3">
            Only a Chama Chairman can edit an existing Chama’s rules. You can still start your own
            new Chama anytime.
          </p>
          <button type="button" class="btn btn-primary btn-sm" (click)="setMode('new')">
            Start a New Chama
          </button>
        </div>
      </div>
    } @else {
      <div class="mx-auto" style="max-width: 760px">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <h1 class="h3 fw-bold mb-1">
              {{ isCreateMode() ? 'Set Up Your Chama' : 'Chama Rules &amp; Settings' }}
            </h1>
            <p class="text-muted small mb-0">
              {{
                isCreateMode()
                  ? 'Define your own group name, contribution schedule, optional loan terms, and member roles.'
                  : 'Update rules, contribution schedules, loans toggle, or member roles on demand.'
              }}
            </p>
          </div>

          <div class="btn-group" role="group" aria-label="Setup mode switch">
            <button
              type="button"
              class="btn btn-sm rounded-pill me-1"
              [class.btn-primary]="isCreateMode()"
              [class.btn-outline-primary]="!isCreateMode()"
              (click)="setMode('new')">
              <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Create New Chama
            </button>
            @if (auth.activeGroupId() && auth.isChair()) {
              <button
                type="button"
                class="btn btn-sm rounded-pill"
                [class.btn-primary]="!isCreateMode()"
                [class.btn-outline-primary]="isCreateMode()"
                (click)="setMode('edit')">
                <i class="bi bi-sliders2 me-1" aria-hidden="true"></i>Edit Active Chama
              </button>
            }
          </div>
        </div>

        <!-- 1. Chama Identity -->
        <div class="card setup-card mb-3">
          <div class="card-body p-4">
            <h2 class="h6 fw-bold mb-3">1. Chama Identity</h2>
            <div class="row g-3">
              <div class="col-md-6">
                <label for="setupChamaName" class="form-label small fw-semibold">Chama Name</label>
                <input
                  id="setupChamaName"
                  type="text"
                  class="form-control"
                  name="chamaName"
                  [(ngModel)]="chamaName"
                  placeholder="Enter your Chama or group name"
                  required />
              </div>
              <div class="col-md-6">
                <label for="setupChamaDesc" class="form-label small fw-semibold">
                  About / Motto / Slang <span class="text-muted fw-normal">(optional)</span>
                </label>
                <input
                  id="setupChamaDesc"
                  type="text"
                  class="form-control"
                  name="chamaDesc"
                  [(ngModel)]="chamaDescription"
                  placeholder="Short explanation, motto, or purpose" />
              </div>
              <div class="col-md-4">
                <label for="setupChannelType" class="form-label small fw-semibold">
                  M-Pesa Collection Method
                </label>
                <select
                  id="setupChannelType"
                  class="form-select"
                  name="collectionChannelType"
                  [(ngModel)]="collectionChannelType">
                  <option value="SEND_MONEY">Send Money (Treasurer Phone)</option>
                  <option value="POCHI">Pochi la Biashara</option>
                  <option value="TILL">Buy Goods Till</option>
                  <option value="PAYBILL">M-Pesa Paybill</option>
                </select>
              </div>
              <div class="col-md-4">
                <label for="setupChannelNumber" class="form-label small fw-semibold">
                  Collection Number
                </label>
                <input
                  id="setupChannelNumber"
                  type="text"
                  class="form-control"
                  name="collectionChannelNumber"
                  [(ngModel)]="collectionChannelNumber"
                  placeholder="0712 345 678 or Paybill/Till" />
              </div>
              @if (collectionChannelType === 'PAYBILL') {
                <div class="col-md-4">
                  <label for="setupAccountRef" class="form-label small fw-semibold">
                    Paybill Account Ref
                  </label>
                  <input
                    id="setupAccountRef"
                    type="text"
                    class="form-control"
                    name="collectionAccountRef"
                    [(ngModel)]="collectionAccountRef"
                    placeholder="e.g. CHAMA01" />
                </div>
              }
            </div>
          </div>
        </div>

        <!-- 2. Contributions & Unlimited Schedule -->
        <div class="card setup-card mb-3">
          <div class="card-body p-4">
            <h2 class="h6 fw-bold mb-1">2. Contributions &amp; Schedule</h2>
            <p class="text-muted small mb-3">
              Define your own contribution terms below, or pick a generic starter idea to customize.
            </p>

            <!-- Generic Optional Starter Suggestions -->
            <div class="d-flex flex-wrap gap-2 mb-3">
              @for (tpl of genericTemplates; track tpl.label) {
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary rounded-pill"
                  (click)="applySuggestion(tpl.label, tpl.isMgr, tpl.isMand)">
                  + {{ tpl.label }}
                </button>
              }
            </div>

            <!-- Saved / Added Rules List -->
            @if (isCreateMode() && draftRules().length > 0) {
              <div class="d-flex flex-column gap-2 mb-3">
                @for (r of draftRules(); track $index) {
                  <div
                    class="soft-tile px-3 py-2 d-flex justify-content-between align-items-center small">
                    <div>
                      <div class="fw-bold">{{ r.name }}</div>
                      <div class="text-muted">
                        KES {{ r.amount }} · {{ r.frequencyLabel }} ·
                        {{ r.isMandatory ? 'Mandatory' : 'Optional Opt-In' }}
                        @if (r.isMerryGoRound) {
                          · <span class="fw-semibold text-primary">Merry-Go-Round</span>
                        }
                      </div>
                    </div>
                    <button
                      type="button"
                      class="btn btn-sm btn-link text-danger p-0"
                      [attr.aria-label]="'Remove ' + r.name"
                      (click)="removeDraftRule($index)">
                      Remove
                    </button>
                  </div>
                }
              </div>
            } @else if (!isCreateMode() && liveRules().length > 0) {
              <div class="d-flex flex-column gap-2 mb-3">
                @for (rule of liveRules(); track rule.id) {
                  <div
                    class="soft-tile px-3 py-2 d-flex flex-wrap justify-content-between align-items-center gap-2 small">
                    <div>
                      <div class="fw-bold">
                        {{ rule.name }}
                        <span class="badge text-bg-light border ms-1">
                          {{ rule.frequencyLabel ?? rule.frequency }}
                        </span>
                        <span
                          class="badge ms-1"
                          [class.text-bg-primary]="rule.isMandatory"
                          [class.text-bg-warning]="!rule.isMandatory">
                          {{ rule.isMandatory ? 'Mandatory' : 'Optional Opt-In' }}
                        </span>
                      </div>
                      <div class="text-muted">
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
                        <label [for]="'lockOptIn-' + rule.id" class="form-check-label">
                          Lock opt-in
                        </label>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            <!-- Inline Contribution Definition -->
            <div class="row g-2 mb-3">
              <div class="col-sm-7">
                <label for="inlineRuleName" class="form-label small fw-semibold">
                  Contribution Name
                </label>
                <input
                  id="inlineRuleName"
                  type="text"
                  class="form-control"
                  name="ruleName"
                  [(ngModel)]="ruleName"
                  placeholder="e.g. Monthly Shares or Emergency Fund" />
              </div>
              <div class="col-sm-5">
                <label for="inlineRuleAmt" class="form-label small fw-semibold">Amount (KES)</label>
                <input
                  id="inlineRuleAmt"
                  type="text"
                  class="form-control"
                  name="ruleAmountText"
                  [(ngModel)]="ruleAmountText"
                  placeholder="e.g. 1000" />
              </div>
            </div>

            <div class="mb-3">
              <div class="form-label small fw-semibold mb-2">Period cadence</div>
              <div class="d-flex flex-wrap gap-2">
                @for (cad of cadenceOptions; track cad.code) {
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill"
                    [class.btn-primary]="ruleFrequency === cad.code"
                    [class.btn-outline-secondary]="ruleFrequency !== cad.code"
                    (click)="ruleFrequency = cad.code">
                    {{ cad.label }}
                  </button>
                }
              </div>
            </div>

            @if (ruleFrequency === 'CUSTOM') {
              <div class="soft-tile p-3 mb-3">
                <div class="row g-2">
                  <div class="col-4 col-sm-3">
                    <label for="customCountInput" class="form-label small fw-semibold">Count</label>
                    <input
                      id="customCountInput"
                      type="number"
                      min="1"
                      max="365"
                      class="form-control form-control-sm"
                      name="customCount"
                      [(ngModel)]="customCount" />
                  </div>
                  <div class="col-8 col-sm-5">
                    <label for="customUnitSelect" class="form-label small fw-semibold"
                      >Pattern</label
                    >
                    <select
                      id="customUnitSelect"
                      class="form-select form-select-sm"
                      name="customUnit"
                      [(ngModel)]="customUnit">
                      <option value="DAYS">Every N Days</option>
                      <option value="WEEKS">Every N Weeks</option>
                      <option value="MONTHS">Every N Months</option>
                      <option value="YEARS">Every N Years</option>
                      <option value="TIMES_PER_WEEK">Times per Week</option>
                      <option value="TIMES_PER_MONTH">Times per Month</option>
                      <option value="TIMES_PER_YEAR">Times per Year</option>
                    </select>
                  </div>
                  <div class="col-12 col-sm-4">
                    <label for="customLabelInput" class="form-label small fw-semibold">
                      Custom Label (optional)
                    </label>
                    <input
                      id="customLabelInput"
                      type="text"
                      class="form-control form-control-sm"
                      name="customLabelText"
                      [(ngModel)]="customLabelText"
                      placeholder="e.g. Every Market Friday" />
                  </div>
                </div>
              </div>
            }

            <div class="mb-3 pt-2 border-top">
              <div class="form-label small fw-semibold mb-2">Participation rule</div>
              <div class="row g-2">
                <div class="col-6">
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill w-100"
                    [class.btn-primary]="ruleMandatory"
                    [class.btn-outline-secondary]="!ruleMandatory"
                    (click)="ruleMandatory = true">
                    Mandatory
                  </button>
                </div>
                <div class="col-6">
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill w-100"
                    [class.btn-primary]="!ruleMandatory"
                    [class.btn-outline-secondary]="ruleMandatory"
                    (click)="ruleMandatory = false">
                    Optional Opt-In
                  </button>
                </div>
              </div>
            </div>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div class="form-check form-switch mb-0">
                <input
                  id="ruleMgrSwitch"
                  class="form-check-input"
                  type="checkbox"
                  name="ruleMerryGoRound"
                  [(ngModel)]="ruleMerryGoRound" />
                <label for="ruleMgrSwitch" class="form-check-label small fw-semibold">
                  Merry-Go-Round (Take Turns Receiving)
                </label>
              </div>

              <button
                type="button"
                class="btn btn-sm btn-outline-primary rounded-pill"
                [disabled]="saving()"
                (click)="commitInlineRule()">
                <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>
                {{
                  isCreateMode() ? 'Add &amp; Define Another Contribution' : 'Save New Contribution'
                }}
              </button>
            </div>

            @if (ruleMerryGoRound) {
              <div class="mt-2">
                <label for="ruleOccasionsField" class="form-label small text-muted mb-1">
                  Special Occasion turns (comma-separated, optional)
                </label>
                <input
                  id="ruleOccasionsField"
                  type="text"
                  class="form-control form-control-sm"
                  name="ruleOccasionsText"
                  [(ngModel)]="ruleOccasionsText"
                  placeholder="e.g. Annual Gathering, Welfare Drive" />
              </div>
            }

            <div class="mt-3 pt-2 border-top">
              <div class="form-check form-switch mb-2">
                <input
                  id="ruleGraceFineSwitch"
                  class="form-check-input"
                  type="checkbox"
                  name="ruleHasGraceFine"
                  [(ngModel)]="ruleHasGraceFine" />
                <label for="ruleGraceFineSwitch" class="form-check-label small fw-semibold">
                  Grace period &amp; automatic late fine (optional)
                </label>
              </div>

              @if (ruleHasGraceFine) {
                <div class="row g-2">
                  <div class="col-4">
                    <label for="ruleDueDayInput" class="form-label small text-muted mb-1">
                      Due Day (1-31)
                    </label>
                    <input
                      id="ruleDueDayInput"
                      type="number"
                      min="1"
                      max="31"
                      class="form-control form-control-sm"
                      name="ruleDueDay"
                      [(ngModel)]="ruleDueDay" />
                  </div>
                  <div class="col-4">
                    <label for="ruleGraceDaysInput" class="form-label small text-muted mb-1">
                      Grace Days
                    </label>
                    <input
                      id="ruleGraceDaysInput"
                      type="number"
                      min="0"
                      max="60"
                      class="form-control form-control-sm"
                      name="ruleGraceDays"
                      [(ngModel)]="ruleGraceDays" />
                  </div>
                  <div class="col-4">
                    <label for="ruleLateFineInput" class="form-label small text-muted mb-1">
                      Late Fine (KES)
                    </label>
                    <input
                      id="ruleLateFineInput"
                      type="text"
                      class="form-control form-control-sm"
                      name="ruleLateFineText"
                      [(ngModel)]="ruleLateFineText"
                      placeholder="e.g. 200" />
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- 3. Offer Loans (Progressive Disclosure) -->
        <div class="card setup-card mb-3">
          <div class="card-body p-4">
            <div class="d-flex justify-content-between align-items-center">
              <div>
                <h2 class="h6 fw-bold mb-0">3. Offer Loans</h2>
                <small class="text-muted">Let members borrow from group savings.</small>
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
                  <label for="setupLoanCap" class="form-label small fw-semibold">
                    Max Loan (KES)
                  </label>
                  <input
                    id="setupLoanCap"
                    type="text"
                    class="form-control"
                    name="maxLoanAmountText"
                    [(ngModel)]="maxLoanAmountText"
                    placeholder="Optional cap" />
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
                    <option value="REDUCING_BALANCE">Reducing</option>
                  </select>
                </div>
                <div class="col-sm-6 col-md-3">
                  <label for="setupLoanMultiplier" class="form-label small fw-semibold">
                    Multiplier (x)
                  </label>
                  <input
                    id="setupLoanMultiplier"
                    type="number"
                    class="form-control"
                    name="maxLoanMultiplier"
                    [(ngModel)]="maxLoanMultiplier" />
                </div>
              </div>
            }
          </div>
        </div>

        <!-- 4. Members & Segregated Roles + Invite Link -->
        <div class="card setup-card mb-4">
          <div class="card-body p-4">
            <h2 class="h6 fw-bold mb-1">4. Members &amp; Roles</h2>
            <p class="text-muted small mb-3">
              Add Kenyan phone numbers now or invite later; accounts auto-link on sign-up.
            </p>

            <div class="row g-2 mb-3">
              <div class="col-sm-4">
                <label for="inlineMemName" class="visually-hidden">Member Name</label>
                <input
                  id="inlineMemName"
                  type="text"
                  class="form-control"
                  name="memFullName"
                  [(ngModel)]="memFullName"
                  placeholder="Name (optional)" />
              </div>
              <div class="col-sm-4">
                <label for="inlineMemPhone" class="visually-hidden">Kenyan Phone</label>
                <input
                  id="inlineMemPhone"
                  type="tel"
                  class="form-control"
                  name="memPhone"
                  [(ngModel)]="memPhone"
                  placeholder="+254 7XX XXX XXX" />
              </div>
              <div class="col-sm-4 d-flex gap-2">
                <label for="inlineMemRole" class="visually-hidden">Role</label>
                <select
                  id="inlineMemRole"
                  class="form-select"
                  name="memRoleOption"
                  [(ngModel)]="memRoleOption">
                  <option value="Member">Member</option>
                  <option value="Chair">Chair</option>
                  <option value="Assistant Chair">Assistant Chair</option>
                  <option value="Treasurer">Treasurer</option>
                  <option value="Secretary">Secretary</option>
                  <option value="Assistant Secretary">Assistant Secretary</option>
                </select>
                <button
                  type="button"
                  class="btn btn-outline-secondary rounded-pill px-3"
                  [disabled]="saving()"
                  (click)="commitInlineMember()">
                  Add
                </button>
              </div>
            </div>

            @if (isCreateMode() && draftMembers().length > 0) {
              <div class="d-flex flex-wrap gap-2 mb-3 pt-2 border-top">
                @for (m of draftMembers(); track $index) {
                  <span class="badge rounded-pill text-bg-light border px-3 py-2">
                    {{ m.fullName }} · {{ m.isAssistant ? 'Asst ' + m.role : m.role }}
                    <button
                      type="button"
                      class="btn-close ms-2"
                      style="font-size: 0.6rem"
                      [attr.aria-label]="'Remove ' + m.fullName"
                      (click)="removeDraftMember($index)"></button>
                  </span>
                }
              </div>
            } @else if (!isCreateMode() && liveMembers().length > 0) {
              <div class="d-flex flex-wrap gap-2 mb-3 pt-2 border-top">
                @for (m of liveMembers(); track m.id) {
                  <span class="badge rounded-pill text-bg-light border px-3 py-2">
                    {{ m.user.fullName }} ·
                    {{ m.roleLabel ?? (m.isAssistant ? 'Asst ' + m.role : m.role) }}
                  </span>
                }
              </div>
            }

            <div class="soft-tile p-3 d-flex justify-content-between align-items-center gap-2">
              <div>
                <div class="small text-muted">Invite Link</div>
                <div class="fw-bold text-primary small">
                  @if (!isCreateMode() && inviteCode()) {
                    hazina.app/join/{{ inviteCode() }}
                  } @else {
                    Generated automatically when you save
                  }
                </div>
              </div>
              @if (!isCreateMode() && inviteCode()) {
                <button
                  type="button"
                  class="btn btn-sm btn-outline-secondary rounded-pill"
                  (click)="copyInviteLink()">
                  <i class="bi bi-clipboard me-1" aria-hidden="true"></i>Share
                </button>
              }
            </div>
          </div>
        </div>

        <button
          type="button"
          class="btn btn-primary w-100 rounded-pill py-3 fw-bold mb-5"
          [disabled]="saving()"
          (click)="saveChama()">
          {{ saving() ? 'Saving Chama...' : 'Save Chama Setup' }}
        </button>
      </div>
    }
  `,
  styles: `
    .setup-card {
      border: 1px solid #dec0b8;
      border-radius: 1.5rem;
      background-color: #fff;
      box-shadow: none;
    }

    .soft-tile {
      background-color: #fff1ed;
      border: 1px solid #dec0b8;
      border-radius: 1rem;
    }
  `,
})
export class SetupPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly requestedMode = signal<'new' | 'edit' | null>(null);
  protected readonly isCreateMode = computed(() => {
    if (this.requestedMode() === 'new') return true;
    if (this.requestedMode() === 'edit' && this.auth.activeGroupId() && this.auth.isChair()) {
      return false;
    }
    // Default to Create New Chama whenever the user is not Chair of the active group!
    return !this.auth.activeGroupId() || !this.auth.isChair();
  });

  protected readonly liveRules = signal<ContributionRuleRecord[]>([]);
  protected readonly liveMembers = signal<MemberRecord[]>([]);
  protected readonly inviteCode = signal('');
  protected readonly saving = signal(false);

  protected chamaName = '';
  protected chamaDescription = '';
  protected collectionChannelType: CollectionChannelType = 'SEND_MONEY';
  protected collectionChannelNumber = '';
  protected collectionAccountRef = '';
  protected enableLoans = false;
  protected loanInterestRate = 10;
  protected loanInterestType: 'FLAT' | 'REDUCING_BALANCE' = 'FLAT';
  protected maxLoanMultiplier = 3;
  protected maxLoanAmountText = '';

  // Blank by default — never pre-populated with hardcoded examples!
  protected readonly draftRules = signal<DraftRule[]>([]);
  protected readonly draftMembers = signal<DraftMember[]>([]);

  protected ruleName = '';
  protected ruleAmountText = '';
  protected ruleFrequency: RuleFrequency = 'MONTHLY';
  protected customCount = 2;
  protected customUnit: CustomIntervalUnit = 'WEEKS';
  protected customLabelText = '';
  protected ruleMandatory = true;
  protected ruleMerryGoRound = false;
  protected ruleOccasionsText = '';
  protected ruleHasGraceFine = false;
  protected ruleDueDay = 5;
  protected ruleGraceDays = 3;
  protected ruleLateFineText = '';

  protected memFullName = '';
  protected memPhone = '';
  protected memRoleOption = 'Member';

  protected readonly cadenceOptions: { code: RuleFrequency; label: string }[] = [
    { code: 'DAILY', label: 'Daily' },
    { code: 'WEEKLY', label: 'Weekly' },
    { code: 'BIWEEKLY', label: 'Bi-Weekly' },
    { code: 'THRICE_MONTHLY', label: 'Thrice / Month' },
    { code: 'MONTHLY', label: 'Monthly' },
    { code: 'QUARTERLY', label: 'Quarterly' },
    { code: 'SEMI_ANNUAL', label: 'Half-Yearly' },
    { code: 'YEARLY', label: 'Yearly' },
    { code: 'AD_HOC', label: 'Ad-Hoc' },
    { code: 'ONE_OFF', label: 'One-Off' },
    { code: 'CUSTOM', label: 'Custom...' },
  ];

  protected readonly genericTemplates = [
    { label: 'Merry-Go-Round', isMgr: true, isMand: false },
    { label: 'Welfare / Emergency', isMgr: false, isMand: true },
    { label: 'Group Savings', isMgr: false, isMand: true },
    { label: 'Event / Goal Pot', isMgr: false, isMand: false },
  ];

  constructor() {
    this.route.queryParamMap.subscribe(params => {
      const m = params.get('mode');
      this.requestedMode.set(m === 'new' ? 'new' : m === 'edit' ? 'edit' : null);
    });

    effect(() => {
      const groupId = this.auth.activeGroupId();
      const create = this.isCreateMode();
      if (!create && groupId) {
        void this.loadGroupForEdit(groupId);
      } else if (create) {
        this.chamaName = '';
        this.chamaDescription = '';
        this.enableLoans = false;
        this.maxLoanAmountText = '';
      }
    });
  }

  protected setMode(mode: 'new' | 'edit'): void {
    this.requestedMode.set(mode);
    void this.router.navigate(['/setup'], {
      queryParams: mode === 'new' ? { mode: 'new' } : { mode: 'edit' },
    });
  }

  protected applySuggestion(title: string, isMgr: boolean, isMand: boolean): void {
    this.ruleName = title;
    this.ruleMerryGoRound = isMgr;
    this.ruleMandatory = isMand;
  }

  protected removeDraftRule(idx: number): void {
    this.draftRules.update(list => list.filter((_, i) => i !== idx));
  }

  protected removeDraftMember(idx: number): void {
    this.draftMembers.update(list => list.filter((_, i) => i !== idx));
  }

  private sanitizeMoney(raw: string): string {
    const cleaned = raw.replace(/[,\s_]/g, '').trim();
    const num = Number(cleaned);
    if (!cleaned || Number.isNaN(num) || num <= 0) return '0.00';
    return num.toFixed(2);
  }

  private computeFrequencyLabel(): string {
    if (this.ruleFrequency === 'CUSTOM') {
      if (this.customLabelText.trim()) return this.customLabelText.trim();
      const n = Math.max(1, Number(this.customCount) || 1);
      switch (this.customUnit) {
        case 'DAYS':
          return n === 1 ? 'Daily' : `Every ${n} Days`;
        case 'WEEKS':
          return n === 1 ? 'Weekly' : `Every ${n} Weeks`;
        case 'MONTHS':
          return n === 1 ? 'Monthly' : `Every ${n} Months`;
        case 'YEARS':
          return n === 1 ? 'Yearly' : `Every ${n} Years`;
        case 'TIMES_PER_WEEK':
          return `${n}x per Week`;
        case 'TIMES_PER_MONTH':
          return `${n}x per Month`;
        case 'TIMES_PER_YEAR':
          return `${n}x per Year`;
      }
    }
    return (
      this.cadenceOptions.find(c => c.code === this.ruleFrequency)?.label ?? this.ruleFrequency
    );
  }

  private buildInlineRule(): DraftRule | null {
    const amt = this.sanitizeMoney(this.ruleAmountText);
    const rawName = this.ruleName.trim();
    if (!rawName && amt === '0.00') return null;
    if (amt === '0.00') return null;

    const occasions = this.ruleMerryGoRound
      ? this.ruleOccasionsText
          .split(',')
          .map(s => s.trim())
          .filter(s => s.length >= 2)
          .map(occasionTitle => ({ occasionTitle }))
      : [];

    return {
      name: rawName || 'Regular Contribution',
      amount: amt,
      frequency: this.ruleFrequency,
      frequencyLabel: this.computeFrequencyLabel(),
      customIntervalCount:
        this.ruleFrequency === 'CUSTOM' ? Math.max(1, Number(this.customCount) || 1) : null,
      customIntervalUnit: this.ruleFrequency === 'CUSTOM' ? this.customUnit : null,
      dueDayOfMonth: this.ruleHasGraceFine
        ? Math.min(31, Math.max(1, Number(this.ruleDueDay) || 5))
        : null,
      gracePeriodDays: this.ruleHasGraceFine ? Math.max(0, Number(this.ruleGraceDays) || 0) : 0,
      lateFineAmount: this.ruleHasGraceFine ? this.sanitizeMoney(this.ruleLateFineText) : '0.00',
      isMandatory: this.ruleMandatory,
      isMerryGoRound: this.ruleMerryGoRound,
      specialOccasions: occasions,
    };
  }

  protected async commitInlineRule(): Promise<void> {
    const draft = this.buildInlineRule();
    if (!draft) {
      this.toasts.show('Enter a contribution amount first', 'danger');
      return;
    }

    if (this.isCreateMode()) {
      this.draftRules.update(list => [...list, draft]);
      this.clearInlineRule();
      return;
    }

    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.saving.set(true);
    try {
      await this.api.createRule(groupId, {
        name: draft.name,
        amount: draft.amount,
        frequency: draft.frequency,
        frequencyLabel: draft.frequencyLabel,
        customIntervalCount: draft.customIntervalCount,
        customIntervalUnit: draft.customIntervalUnit,
        dueDayOfMonth: draft.dueDayOfMonth,
        gracePeriodDays: draft.gracePeriodDays,
        lateFineAmount: draft.lateFineAmount,
        isMandatory: draft.isMandatory,
        isMerryGoRound: draft.isMerryGoRound,
        ...(draft.specialOccasions.length > 0 ? { specialOccasions: draft.specialOccasions } : {}),
      });
      this.clearInlineRule();
      this.toasts.show(`Added "${draft.name}" (${draft.frequencyLabel})`);
      await this.loadGroupForEdit(groupId);
    } catch {
      this.toasts.show('Failed to add contribution rule', 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  private clearInlineRule(): void {
    this.ruleName = '';
    this.ruleAmountText = '';
    this.customLabelText = '';
    this.ruleOccasionsText = '';
    this.ruleLateFineText = '';
    this.ruleHasGraceFine = false;
  }

  private parseRoleOption(opt: string): { role: GroupRole; isAssistant: boolean } {
    switch (opt) {
      case 'Chair':
        return { role: 'CHAIR', isAssistant: false };
      case 'Assistant Chair':
        return { role: 'CHAIR', isAssistant: true };
      case 'Treasurer':
        return { role: 'TREASURER', isAssistant: false };
      case 'Secretary':
        return { role: 'SECRETARY', isAssistant: false };
      case 'Assistant Secretary':
        return { role: 'SECRETARY', isAssistant: true };
      default:
        return { role: 'MEMBER', isAssistant: false };
    }
  }

  private buildInlineMember(): DraftMember | null {
    const phone = this.memPhone.trim();
    if (!phone) return null;
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 9) return null;
    const { role, isAssistant } = this.parseRoleOption(this.memRoleOption);
    return {
      fullName: this.memFullName.trim() || `Member ${digits.slice(-4)}`,
      phone,
      role,
      isAssistant,
    };
  }

  protected async commitInlineMember(): Promise<void> {
    const member = this.buildInlineMember();
    if (!member) {
      this.toasts.show('Enter a valid Kenyan phone number (e.g. 0712 345 678)', 'danger');
      return;
    }

    if (this.isCreateMode()) {
      this.draftMembers.update(list => [...list, member]);
      this.memFullName = '';
      this.memPhone = '';
      return;
    }

    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.saving.set(true);
    try {
      await this.api.manualAddMember(groupId, member);
      this.memFullName = '';
      this.memPhone = '';
      this.toasts.show('Member pre-onboarded by phone!');
      await this.loadGroupForEdit(groupId);
    } catch {
      this.toasts.show('Could not pre-onboard member — verify Kenyan phone format', 'danger');
    } finally {
      this.saving.set(false);
    }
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

  protected async copyInviteLink(): Promise<void> {
    const code = this.inviteCode();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(
        `Join "${this.chamaName}" on Hazina! Code: ${code} (https://edwinmambo.github.io/hazina-web/join/${code})`
      );
      this.toasts.show('Invite link copied to clipboard!');
    } catch {
      this.toasts.show(`Invite Code: ${code}`);
    }
  }

  protected async saveChama(): Promise<void> {
    if (this.chamaName.trim().length < 2) {
      this.toasts.show('Enter your Chama name first', 'danger');
      return;
    }

    const pendingRule = this.buildInlineRule();
    if (this.isCreateMode() && this.ruleName.trim() && !pendingRule) {
      this.toasts.show(`Enter the KES amount for "${this.ruleName.trim()}"`, 'danger');
      return;
    }
    const pendingMember = this.buildInlineMember();

    const capClean = this.enableLoans ? this.sanitizeMoney(this.maxLoanAmountText) : '0.00';
    const cap = capClean !== '0.00' ? capClean : null;

    this.saving.set(true);
    try {
      if (this.isCreateMode()) {
        const rulesToCreate = [...this.draftRules(), ...(pendingRule ? [pendingRule] : [])];
        const membersToCreate = [...this.draftMembers(), ...(pendingMember ? [pendingMember] : [])];

        const created = await this.api.createGroup({
          name: this.chamaName.trim(),
          ...(this.chamaDescription.trim() ? { description: this.chamaDescription.trim() } : {}),
          collectionChannelType: this.collectionChannelType,
          ...(this.collectionChannelNumber.trim()
            ? { collectionChannelNumber: this.collectionChannelNumber.trim() }
            : {}),
          ...(this.collectionAccountRef.trim()
            ? { collectionAccountRef: this.collectionAccountRef.trim() }
            : {}),
          enableLoans: this.enableLoans,
          loanInterestRatePercent: Number(this.loanInterestRate) || 10,
          loanInterestType: this.loanInterestType,
          maxLoanMultiplier: Number(this.maxLoanMultiplier) || 3,
          maxLoanAmount: cap,
          ...(rulesToCreate.length > 0
            ? {
                rules: rulesToCreate.map(r => ({
                  name: r.name,
                  amount: r.amount,
                  frequency: r.frequency,
                  frequencyLabel: r.frequencyLabel,
                  customIntervalCount: r.customIntervalCount,
                  customIntervalUnit: r.customIntervalUnit,
                  dueDayOfMonth: r.dueDayOfMonth,
                  gracePeriodDays: r.gracePeriodDays,
                  lateFineAmount: r.lateFineAmount,
                  isMandatory: r.isMandatory,
                  isMerryGoRound: r.isMerryGoRound,
                  ...(r.specialOccasions.length > 0
                    ? { specialOccasions: r.specialOccasions }
                    : {}),
                })),
              }
            : {}),
          ...(membersToCreate.length > 0 ? { initialMembers: membersToCreate } : {}),
        });
        this.draftRules.set([]);
        this.draftMembers.set([]);
        this.clearInlineRule();
        this.memFullName = '';
        this.memPhone = '';
        await this.auth.refreshProfile();
        this.auth.selectGroup(created.id);
        this.toasts.show(`Saved "${created.name}"! Invite Code: ${created.inviteCode}`);
        await this.router.navigate(['/dashboard']);
      } else {
        const groupId = this.auth.activeGroupId();
        if (!groupId) return;
        if (pendingRule) {
          await this.api.createRule(groupId, {
            name: pendingRule.name,
            amount: pendingRule.amount,
            frequency: pendingRule.frequency,
            frequencyLabel: pendingRule.frequencyLabel,
            customIntervalCount: pendingRule.customIntervalCount,
            customIntervalUnit: pendingRule.customIntervalUnit,
            dueDayOfMonth: pendingRule.dueDayOfMonth,
            gracePeriodDays: pendingRule.gracePeriodDays,
            lateFineAmount: pendingRule.lateFineAmount,
            isMandatory: pendingRule.isMandatory,
            isMerryGoRound: pendingRule.isMerryGoRound,
            ...(pendingRule.specialOccasions.length > 0
              ? { specialOccasions: pendingRule.specialOccasions }
              : {}),
          });
          this.clearInlineRule();
        }
        if (pendingMember) {
          await this.api.manualAddMember(groupId, pendingMember);
          this.memFullName = '';
          this.memPhone = '';
        }
        await this.api.updateGroupSettings(groupId, {
          name: this.chamaName.trim(),
          description: this.chamaDescription.trim() || null,
          collectionChannelType: this.collectionChannelType,
          collectionChannelNumber: this.collectionChannelNumber.trim() || null,
          collectionAccountRef: this.collectionAccountRef.trim() || null,
          enableLoans: this.enableLoans,
          loanInterestRatePercent: Number(this.loanInterestRate) || 10,
          loanInterestType: this.loanInterestType,
          maxLoanMultiplier: Number(this.maxLoanMultiplier) || 3,
          maxLoanAmount: cap,
        });
        await this.auth.refreshProfile();
        await this.loadGroupForEdit(groupId);
        this.toasts.show('Chama settings saved!');
      }
    } catch {
      this.toasts.show('Could not save Chama setup — check inputs and try again', 'danger');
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
    this.collectionChannelType = details.collectionChannelType ?? 'SEND_MONEY';
    this.collectionChannelNumber = details.collectionChannelNumber ?? '';
    this.collectionAccountRef = details.collectionAccountRef ?? '';
    this.enableLoans = details.enableLoans;
    this.loanInterestRate = Number(details.loanInterestRatePercent) || 10;
    this.loanInterestType = details.loanInterestType;
    this.maxLoanMultiplier = Number(details.maxLoanMultiplier) || 3;
    this.maxLoanAmountText = details.maxLoanAmount ?? '';
    this.inviteCode.set(details.inviteCode);
    this.liveRules.set(rules);
    this.liveMembers.set(members);
  }
}
