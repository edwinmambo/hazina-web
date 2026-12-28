import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type {
  ArrearsMemberRow,
  ContributionRecord,
  MemberRecord,
  PaymentTransactionRecord,
} from '../../shared/models/api.models';

@Component({
  selector: 'app-contributions-page',
  imports: [FormsModule, DatePipe, MoneyDisplay],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Contributions &amp; M-Pesa Reconciliation</h1>
        <p class="text-muted small mb-0">
          Initiate Daraja STK pushes, verify M-Pesa receipts, record manual payments, and track
          monthly arrears.
        </p>
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-success btn-sm" (click)="showStkModal.set(true)">
          <i class="bi bi-phone-vibrate me-1" aria-hidden="true"></i>Pay via M-Pesa STK
        </button>

        @if (auth.canManageFinances()) {
          <button type="button" class="btn btn-primary btn-sm" (click)="showRecordModal.set(true)">
            <i class="bi bi-plus-circle me-1" aria-hidden="true"></i>Record Payment
          </button>
        }
      </div>
    </div>

    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div class="btn-group" role="group" aria-label="Contributions view selector">
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="activeTab() === 'contributions'"
          [class.btn-outline-primary]="activeTab() !== 'contributions'"
          (click)="activeTab.set('contributions')">
          Posted Contributions ({{ contributions().length }})
        </button>
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="activeTab() === 'mpesa'"
          [class.btn-outline-primary]="activeTab() !== 'mpesa'"
          (click)="activeTab.set('mpesa')">
          M-Pesa Webhook Log ({{ payments().length }})
        </button>
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="activeTab() === 'arrears'"
          [class.btn-outline-primary]="activeTab() !== 'arrears'"
          (click)="activeTab.set('arrears')">
          Arrears ({{ arrears().length }})
        </button>
      </div>

      <div class="d-flex align-items-center gap-2">
        <label for="contribMonthFilter" class="small text-muted fw-semibold">Month:</label>
        <input
          id="contribMonthFilter"
          type="month"
          class="form-control form-control-sm"
          style="width: 150px"
          [ngModel]="filterMonth()"
          (ngModelChange)="onMonthChange($event)" />
      </div>
    </div>

    @if (activeTab() === 'contributions') {
      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">Date</th>
                  <th>Member</th>
                  <th>Period</th>
                  <th>Category</th>
                  <th>Method / Receipt</th>
                  <th class="text-end pe-3">Amount</th>
                </tr>
              </thead>
              <tbody>
                @for (c of contributions(); track c.id) {
                  <tr>
                    <td class="ps-3">{{ c.paidAt | date: 'mediumDate' }}</td>
                    <td class="fw-semibold">{{ c.membership.user.fullName }}</td>
                    <td>{{ c.periodMonth }}</td>
                    <td>
                      <span class="badge text-bg-light border">{{ c.category }}</span>
                    </td>
                    <td>
                      <span class="badge text-bg-success-subtle text-success me-1">
                        {{ c.paymentMethod }}
                      </span>
                      @if (c.externalRef) {
                        <code>{{ c.externalRef }}</code>
                      }
                    </td>
                    <td class="text-end pe-3 fw-bold">
                      <app-money-display [amount]="c.amount" />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    } @else if (activeTab() === 'mpesa') {
      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">Initiated</th>
                  <th>Member &amp; Phone</th>
                  <th>Purpose</th>
                  <th>Receipt #</th>
                  <th>Status</th>
                  <th class="text-end">Amount</th>
                  <th class="text-end pe-3">Mock Webhook</th>
                </tr>
              </thead>
              <tbody>
                @for (p of payments(); track p.id) {
                  <tr>
                    <td class="ps-3">{{ p.createdAt | date: 'short' }}</td>
                    <td>
                      <div class="fw-semibold">{{ p.membership.user.fullName }}</div>
                      <div class="text-muted">{{ p.phone }}</div>
                    </td>
                    <td>{{ p.purpose }}</td>
                    <td>
                      @if (p.mpesaReceiptNumber) {
                        <code>{{ p.mpesaReceiptNumber }}</code>
                      } @else {
                        <span class="text-muted">Awaiting callback</span>
                      }
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.text-bg-success]="p.status === 'COMPLETED'"
                        [class.text-bg-warning]="p.status === 'PENDING'"
                        [class.text-bg-danger]="p.status === 'FAILED'">
                        {{ p.status }}
                      </span>
                    </td>
                    <td class="text-end fw-semibold">
                      <app-money-display [amount]="p.amount" />
                    </td>
                    <td class="text-end pe-3">
                      @if (p.status === 'PENDING') {
                        <div class="btn-group btn-group-sm">
                          <button
                            type="button"
                            class="btn btn-outline-success"
                            (click)="simulateWebhook(p.id, 'SUCCESS')">
                            Confirm Callback
                          </button>
                          <button
                            type="button"
                            class="btn btn-outline-danger"
                            (click)="simulateWebhook(p.id, 'CANCELLED')">
                            Cancel
                          </button>
                        </div>
                      } @else {
                        <span class="text-muted">Reconciled</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    } @else {
      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          @if (arrears().length === 0) {
            <div class="p-4 text-center text-success">
              Zero arrears for {{ filterMonth() }} — all members have met monthly targets!
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0 small">
                <thead class="table-light">
                  <tr>
                    <th class="ps-3">Member</th>
                    <th>Phone</th>
                    <th class="text-end">Expected</th>
                    <th class="text-end">Paid</th>
                    <th class="text-end pe-3">Shortfall</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of arrears(); track a.membershipId) {
                    <tr>
                      <td class="ps-3 fw-semibold">{{ a.user.fullName }}</td>
                      <td>{{ a.user.phone }}</td>
                      <td class="text-end"><app-money-display [amount]="a.expectedAmount" /></td>
                      <td class="text-end"><app-money-display [amount]="a.paidAmount" /></td>
                      <td class="text-end pe-3 text-danger fw-bold">
                        <app-money-display [amount]="a.shortfallAmount" />
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      </div>
    }

    @if (showStkModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="stkModalTitle">
        <div class="card shadow-lg border-0" style="max-width: 440px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="stkModalTitle" class="h6 fw-bold mb-0">Initiate M-Pesa STK Push</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showStkModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitStkPush()">
              <div class="mb-3">
                <label for="stkAmountInput" class="form-label fw-semibold">Amount (KES)</label>
                <input
                  id="stkAmountInput"
                  type="number"
                  class="form-control"
                  name="stkAmount"
                  [(ngModel)]="stkAmount"
                  required />
              </div>
              <div class="mb-3">
                <label for="stkCategorySelect" class="form-label fw-semibold">Fund Category</label>
                <select
                  id="stkCategorySelect"
                  class="form-select"
                  name="stkCategory"
                  [(ngModel)]="stkCategory">
                  <option value="MONTHLY_DUES">MONTHLY_DUES (Savings 3000)</option>
                  <option value="MERRY_GO_ROUND">MERRY_GO_ROUND (Pool 3100)</option>
                  <option value="SPECIAL_FUND">SPECIAL_FUND (Welfare 3100)</option>
                </select>
              </div>
              <div class="form-check mb-3">
                <input
                  id="stkAutoCompleteCheck"
                  type="checkbox"
                  class="form-check-input"
                  name="stkAutoComplete"
                  [(ngModel)]="stkAutoComplete" />
                <label for="stkAutoCompleteCheck" class="form-check-label small">
                  Auto-deliver mock Daraja callback immediately
                </label>
              </div>
              <button type="submit" class="btn btn-success w-100" [disabled]="busy()">
                Send STK Prompt
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    @if (showRecordModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="recordModalTitle">
        <div class="card shadow-lg border-0" style="max-width: 480px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="recordModalTitle" class="h6 fw-bold mb-0">Record Member Contribution</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showRecordModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitManualContribution()">
              <div class="mb-3">
                <label for="recMemberSelect" class="form-label fw-semibold">Member</label>
                <select
                  id="recMemberSelect"
                  class="form-select"
                  name="recMembershipId"
                  [(ngModel)]="recMembershipId"
                  required>
                  @for (m of members(); track m.id) {
                    <option [ngValue]="m.id">{{ m.user.fullName }} ({{ m.user.phone }})</option>
                  }
                </select>
              </div>
              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label for="recAmountInput" class="form-label fw-semibold">Amount (KES)</label>
                  <input
                    id="recAmountInput"
                    type="number"
                    class="form-control"
                    name="recAmount"
                    [(ngModel)]="recAmount"
                    required />
                </div>
                <div class="col-6">
                  <label for="recPeriodInput" class="form-label fw-semibold">Billing Month</label>
                  <input
                    id="recPeriodInput"
                    type="month"
                    class="form-control"
                    name="recPeriod"
                    [(ngModel)]="recPeriod"
                    required />
                </div>
              </div>
              <div class="row g-2 mb-3">
                <div class="col-6">
                  <label for="recCategorySelect" class="form-label fw-semibold">Category</label>
                  <select
                    id="recCategorySelect"
                    class="form-select"
                    name="recCategory"
                    [(ngModel)]="recCategory">
                    <option value="MONTHLY_DUES">MONTHLY_DUES</option>
                    <option value="MERRY_GO_ROUND">MERRY_GO_ROUND</option>
                    <option value="SPECIAL_FUND">SPECIAL_FUND</option>
                  </select>
                </div>
                <div class="col-6">
                  <label for="recMethodSelect" class="form-label fw-semibold">Method</label>
                  <select
                    id="recMethodSelect"
                    class="form-select"
                    name="recMethod"
                    [(ngModel)]="recMethod">
                    <option value="MPESA">MPESA</option>
                    <option value="CASH">CASH</option>
                    <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                  </select>
                </div>
              </div>
              <div class="mb-3">
                <label for="recRefInput" class="form-label fw-semibold">Receipt / Reference</label>
                <input
                  id="recRefInput"
                  type="text"
                  class="form-control"
                  name="recRef"
                  [(ngModel)]="recRef"
                  placeholder="e.g. SKM492HZN12" />
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                Post Contribution to Ledger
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
      background-color: rgb(15 23 42 / 55%);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1055;
      padding: 1rem;
    }
  `,
})
export class ContributionsPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);

  protected readonly activeTab = signal<'contributions' | 'mpesa' | 'arrears'>('contributions');
  protected readonly filterMonth = signal('2026-12');
  protected readonly contributions = signal<ContributionRecord[]>([]);
  protected readonly payments = signal<PaymentTransactionRecord[]>([]);
  protected readonly arrears = signal<ArrearsMemberRow[]>([]);
  protected readonly members = signal<MemberRecord[]>([]);

  protected readonly showStkModal = signal(false);
  protected readonly showRecordModal = signal(false);
  protected readonly busy = signal(false);

  protected stkAmount = 5000;
  protected stkCategory: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND' = 'MONTHLY_DUES';
  protected stkAutoComplete = true;

  protected recMembershipId = '';
  protected recAmount = 5000;
  protected recPeriod = '2026-12';
  protected recCategory: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND' = 'MONTHLY_DUES';
  protected recMethod: 'CASH' | 'MPESA' | 'BANK_TRANSFER' = 'MPESA';
  protected recRef = '';

  constructor() {
    effect(() => {
      const groupId = this.auth.activeGroupId();
      const month = this.filterMonth();
      if (groupId) {
        void this.loadData(groupId, month);
      }
    });
  }

  protected onMonthChange(month: string): void {
    if (month) {
      this.filterMonth.set(month);
    }
  }

  protected async submitStkPush(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.busy.set(true);
    try {
      await this.api.initiateStkPush(groupId, {
        idempotencyKey: crypto.randomUUID(),
        amount: String(this.stkAmount),
        purpose: 'CONTRIBUTION',
        contributionCategory: this.stkCategory,
        periodMonth: this.filterMonth(),
        autoCompleteMock: this.stkAutoComplete,
      });
      this.showStkModal.set(false);
      this.toasts.show(
        this.stkAutoComplete
          ? 'M-Pesa STK Push reconciled & posted to ledger!'
          : 'M-Pesa STK Push sent — awaiting callback in M-Pesa tab'
      );
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('M-Pesa STK Push failed', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async simulateWebhook(
    paymentId: string,
    outcome: 'SUCCESS' | 'CANCELLED'
  ): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.simulateMpesaCallback(groupId, paymentId, outcome);
      this.toasts.show(
        outcome === 'SUCCESS'
          ? 'Daraja callback verified & posted to ledger!'
          : 'Payment marked cancelled',
        outcome === 'SUCCESS' ? 'success' : 'info'
      );
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Failed to simulate M-Pesa callback', 'danger');
    }
  }

  protected async submitManualContribution(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId || !this.recMembershipId) return;
    this.busy.set(true);
    try {
      await this.api.recordContribution(groupId, {
        idempotencyKey: crypto.randomUUID(),
        membershipId: this.recMembershipId,
        category: this.recCategory,
        amount: String(this.recAmount),
        periodMonth: this.recPeriod,
        paymentMethod: this.recMethod,
        ...(this.recRef.trim() ? { externalRef: this.recRef.trim() } : {}),
      });
      this.showRecordModal.set(false);
      this.recRef = '';
      this.toasts.show('Contribution posted to general ledger!');
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Failed to record contribution', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  private async loadData(groupId: string, month: string): Promise<void> {
    const [contribs, payments, dash, members] = await Promise.all([
      this.api.listContributions(groupId, { periodMonth: month }),
      this.api.listPayments(groupId),
      this.api.getDashboard(groupId, month),
      this.api.listMembers(groupId),
    ]);
    this.contributions.set(contribs.items);
    this.payments.set(payments);
    this.arrears.set(dash.arrears.membersInArrears);
    this.members.set(members);
    if (!this.recMembershipId && members.length > 0) {
      this.recMembershipId = members[0].id;
    }
  }
}
