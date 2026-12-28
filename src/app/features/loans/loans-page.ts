import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type { LoanRecord } from '../../shared/models/api.models';

@Component({
  selector: 'app-loans-page',
  imports: [FormsModule, DatePipe, MoneyDisplay],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Loans, Disbursements &amp; Schedules</h1>
        <p class="text-muted small mb-0">
          Chairman approves credit applications; Treasurer disburses liquidity and posts repayments
          &amp; fines.
        </p>
      </div>

      @if (auth.enableLoans()) {
        <button type="button" class="btn btn-primary btn-sm" (click)="showRequestModal.set(true)">
          <i class="bi bi-plus-circle me-1" aria-hidden="true"></i>Request Loan
        </button>
      }
    </div>

    @if (!auth.enableLoans()) {
      <div class="alert alert-secondary">
        Loans are disabled for this Chama. The Chairman can enable loans anytime under
        <strong>Chama Setup &amp; Rules</strong>.
      </div>
    } @else {
      <div class="d-flex flex-wrap gap-2 mb-3">
        @for (st of statuses; track st) {
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-dark]="statusFilter() === st"
            [class.btn-outline-secondary]="statusFilter() !== st"
            (click)="setFilter(st)">
            {{ st }}
          </button>
        }
      </div>

      <div class="row g-3">
        <div [class.col-lg-7]="selectedLoan()" [class.col-12]="!selectedLoan()">
          <div class="card border-0 shadow-sm">
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 small">
                  <thead class="table-light">
                    <tr>
                      <th class="ps-3">Borrower &amp; Purpose</th>
                      <th>Status</th>
                      <th class="text-end">Principal</th>
                      <th class="text-end">Outstanding</th>
                      <th class="text-end pe-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (loan of loans(); track loan.id) {
                      <tr [class.table-active]="selectedLoan()?.id === loan.id">
                        <td class="ps-3">
                          <div class="fw-semibold">{{ loan.borrower.user.fullName }}</div>
                          <div class="text-muted">{{ loan.purpose }} ({{ loan.termMonths }}m)</div>
                        </td>
                        <td>
                          <span
                            class="badge"
                            [class.text-bg-warning]="loan.status === 'PENDING'"
                            [class.text-bg-info]="loan.status === 'APPROVED'"
                            [class.text-bg-primary]="loan.status === 'ACTIVE'"
                            [class.text-bg-success]="loan.status === 'REPAID'"
                            [class.text-bg-danger]="loan.status === 'REJECTED'">
                            {{ loan.status }}
                          </span>
                        </td>
                        <td class="text-end">
                          <app-money-display [amount]="loan.principalAmount" />
                        </td>
                        <td class="text-end fw-bold">
                          <app-money-display [amount]="loan.outstandingBalance" />
                        </td>
                        <td class="text-end pe-3">
                          <div class="d-inline-flex gap-1">
                            <button
                              type="button"
                              class="btn btn-sm btn-outline-secondary"
                              (click)="selectedLoan.set(loan)">
                              Schedule
                            </button>

                            @if (auth.isChair() && loan.status === 'PENDING') {
                              <button
                                type="button"
                                class="btn btn-sm btn-success"
                                (click)="approveLoan(loan)">
                                Approve
                              </button>
                              <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                (click)="rejectLoan(loan)">
                                Reject
                              </button>
                            }

                            @if (auth.isTreasurer() && loan.status === 'APPROVED') {
                              <button
                                type="button"
                                class="btn btn-sm btn-primary"
                                (click)="disburse(loan)">
                                Disburse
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
        </div>

        @if (selectedLoan(); as sel) {
          <div class="col-lg-5">
            <div class="card border-0 shadow-sm">
              <div
                class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
                <div>
                  <h2 class="h6 fw-bold mb-0">{{ sel.borrower.user.fullName }} — Loan Detail</h2>
                  <small class="text-muted"
                    >{{ sel.interestRatePercent }}% {{ sel.interestType }}</small
                  >
                </div>
                <button
                  type="button"
                  class="btn-close"
                  aria-label="Close loan details"
                  (click)="selectedLoan.set(null)"></button>
              </div>
              <div class="card-body">
                <div class="row g-2 mb-3 small">
                  <div class="col-6">
                    <div class="p-2 bg-light rounded">
                      <div class="text-muted">Total Payable</div>
                      <div class="fw-bold">
                        <app-money-display [amount]="sel.totalPayableAmount" />
                      </div>
                    </div>
                  </div>
                  <div class="col-6">
                    <div class="p-2 bg-light rounded">
                      <div class="text-muted">Paid / Fines Accrued</div>
                      <div class="fw-bold">
                        <app-money-display [amount]="sel.amountPaid" /> ·
                        <span class="text-danger">
                          <app-money-display [amount]="sel.finesAccrued" />
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                @if (auth.isTreasurer() && sel.status === 'ACTIVE') {
                  <div class="d-flex gap-2 mb-3">
                    <button
                      type="button"
                      class="btn btn-sm btn-success flex-grow-1"
                      (click)="openRepayModal(sel)">
                      Record Repayment
                    </button>
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-warning"
                      (click)="openFineModal(sel)">
                      Assess Fine
                    </button>
                  </div>
                }

                <h3 class="h6 fw-bold small text-uppercase text-muted">Amortization Schedule</h3>
                <div class="table-responsive mb-3">
                  <table class="table table-sm mb-0 small">
                    <thead class="table-light">
                      <tr>
                        <th>#</th>
                        <th>Due</th>
                        <th class="text-end">Principal</th>
                        <th class="text-end">Interest</th>
                        <th class="text-end">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (inst of sel.schedule; track inst.installmentNumber) {
                        <tr>
                          <td>{{ inst.installmentNumber }}</td>
                          <td>{{ inst.dueDate }}</td>
                          <td class="text-end">
                            <app-money-display [amount]="inst.principalDue" />
                          </td>
                          <td class="text-end">
                            <app-money-display [amount]="inst.interestDue" />
                          </td>
                          <td class="text-end fw-semibold">
                            <app-money-display [amount]="inst.totalDue" />
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>

                @if (sel.repayments.length > 0) {
                  <h3 class="h6 fw-bold small text-uppercase text-muted">Posted Repayments</h3>
                  <ul class="list-group list-group-flush small">
                    @for (rep of sel.repayments; track rep.id) {
                      <li class="list-group-item px-0 d-flex justify-content-between">
                        <span>
                          {{ rep.paidAt | date: 'shortDate' }} ({{ rep.paymentMethod }})
                        </span>
                        <span class="fw-semibold">
                          <app-money-display [amount]="rep.amount" />
                        </span>
                      </li>
                    }
                  </ul>
                }
              </div>
            </div>
          </div>
        }
      </div>
    }

    @if (showRequestModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="reqLoanTitle">
        <div class="card shadow-lg border-0" style="max-width: 440px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="reqLoanTitle" class="h6 fw-bold mb-0">Request Chama Loan</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showRequestModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitLoanRequest()">
              <div class="mb-3">
                <label for="loanPrincipalInput" class="form-label fw-semibold"
                  >Principal (KES)</label
                >
                <input
                  id="loanPrincipalInput"
                  type="number"
                  class="form-control"
                  name="reqPrincipal"
                  [(ngModel)]="reqPrincipal"
                  required />
              </div>
              <div class="mb-3">
                <label for="loanTermInput" class="form-label fw-semibold">Term (Months)</label>
                <input
                  id="loanTermInput"
                  type="number"
                  min="1"
                  max="24"
                  class="form-control"
                  name="reqTerm"
                  [(ngModel)]="reqTerm"
                  required />
              </div>
              <div class="mb-3">
                <label for="loanPurposeInput" class="form-label fw-semibold">Purpose</label>
                <input
                  id="loanPurposeInput"
                  type="text"
                  class="form-control"
                  name="reqPurpose"
                  [(ngModel)]="reqPurpose"
                  placeholder="e.g. Agribusiness Working Capital"
                  required />
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                Submit Application
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    @if (showRepayModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="repayLoanTitle">
        <div class="card shadow-lg border-0" style="max-width: 420px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="repayLoanTitle" class="h6 fw-bold mb-0">Record Loan Repayment</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showRepayModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitRepayment()">
              <div class="mb-3">
                <label for="repayAmtInput" class="form-label fw-semibold">Amount (KES)</label>
                <input
                  id="repayAmtInput"
                  type="number"
                  class="form-control"
                  name="repayAmount"
                  [(ngModel)]="repayAmount"
                  required />
              </div>
              <div class="mb-3">
                <label for="repayRefInput" class="form-label fw-semibold">M-Pesa / Bank Ref</label>
                <input
                  id="repayRefInput"
                  type="text"
                  class="form-control"
                  name="repayRef"
                  [(ngModel)]="repayRef"
                  placeholder="e.g. SLR820KMA" />
              </div>
              <button type="submit" class="btn btn-success w-100" [disabled]="busy()">
                Post Waterfall Repayment
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    @if (showFineModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="fineLoanTitle">
        <div class="card shadow-lg border-0" style="max-width: 420px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="fineLoanTitle" class="h6 fw-bold mb-0">Assess Late Penalty Fine</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showFineModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitFine()">
              <div class="mb-3">
                <label for="fineAmtInput" class="form-label fw-semibold">Fine Amount (KES)</label>
                <input
                  id="fineAmtInput"
                  type="number"
                  class="form-control"
                  name="fineAmount"
                  [(ngModel)]="fineAmount"
                  required />
              </div>
              <div class="mb-3">
                <label for="fineReasonInput" class="form-label fw-semibold">Reason</label>
                <input
                  id="fineReasonInput"
                  type="text"
                  class="form-control"
                  name="fineReason"
                  [(ngModel)]="fineReason"
                  placeholder="Late monthly installment"
                  required />
              </div>
              <button type="submit" class="btn btn-warning w-100" [disabled]="busy()">
                Assess Fine &amp; Post Journal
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
export class LoansPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);

  protected readonly statuses = ['ALL', 'PENDING', 'APPROVED', 'ACTIVE', 'REPAID', 'REJECTED'];
  protected readonly statusFilter = signal('ALL');
  protected readonly loans = signal<LoanRecord[]>([]);
  protected readonly selectedLoan = signal<LoanRecord | null>(null);

  protected readonly showRequestModal = signal(false);
  protected readonly showRepayModal = signal(false);
  protected readonly showFineModal = signal(false);
  protected readonly busy = signal(false);

  protected reqPrincipal = 15000;
  protected reqTerm = 3;
  protected reqPurpose = '';

  protected repayAmount = 5000;
  protected repayRef = '';

  protected fineAmount = 500;
  protected fineReason = 'Late installment penalty';

  constructor() {
    effect(() => {
      const groupId = this.auth.activeGroupId();
      const st = this.statusFilter();
      if (groupId && this.auth.enableLoans()) {
        void this.loadLoans(groupId, st);
      }
    });
  }

  protected setFilter(st: string): void {
    this.statusFilter.set(st);
  }

  protected async submitLoanRequest(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId || !this.reqPurpose.trim()) return;
    this.busy.set(true);
    try {
      await this.api.requestLoan(groupId, {
        idempotencyKey: crypto.randomUUID(),
        principalAmount: String(this.reqPrincipal),
        termMonths: this.reqTerm,
        purpose: this.reqPurpose.trim(),
      });
      this.showRequestModal.set(false);
      this.reqPurpose = '';
      this.toasts.show('Loan request submitted for Chair approval');
      await this.loadLoans(groupId, this.statusFilter());
    } catch {
      this.toasts.show('Loan request declined — check borrowing limit or active loans', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async approveLoan(loan: LoanRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.reviewLoan(groupId, loan.id, { action: 'APPROVE' });
      this.toasts.show(`Approved loan for ${loan.borrower.user.fullName}`);
      await this.loadLoans(groupId, this.statusFilter());
    } catch {
      this.toasts.show('Could not approve loan', 'danger');
    }
  }

  protected async rejectLoan(loan: LoanRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.reviewLoan(groupId, loan.id, {
        action: 'REJECT',
        rejectionReason: 'Deferred to next monthly liquidity cycle',
      });
      this.toasts.show(`Rejected loan for ${loan.borrower.user.fullName}`, 'info');
      await this.loadLoans(groupId, this.statusFilter());
    } catch {
      this.toasts.show('Could not reject loan', 'danger');
    }
  }

  protected async disburse(loan: LoanRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      await this.api.disburseLoan(groupId, loan.id, {
        idempotencyKey: crypto.randomUUID(),
        externalRef: `B2C-${Date.now().toString().slice(-6)}`,
      });
      this.toasts.show('Loan disbursed from Chama Cash Pool and posted to ledger!');
      await this.loadLoans(groupId, this.statusFilter());
    } catch {
      this.toasts.show('Insufficient Chama pool liquidity to disburse loan', 'danger');
    }
  }

  protected openRepayModal(loan: LoanRecord): void {
    this.selectedLoan.set(loan);
    this.repayAmount = Math.min(16500, Number(loan.outstandingBalance) || 5000);
    this.showRepayModal.set(true);
  }

  protected openFineModal(loan: LoanRecord): void {
    this.selectedLoan.set(loan);
    this.showFineModal.set(true);
  }

  protected async submitRepayment(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    const loan = this.selectedLoan();
    if (!groupId || !loan) return;
    this.busy.set(true);
    try {
      await this.api.recordLoanRepayment(groupId, loan.id, {
        idempotencyKey: crypto.randomUUID(),
        amount: String(this.repayAmount),
        paymentMethod: 'MPESA',
        ...(this.repayRef.trim() ? { externalRef: this.repayRef.trim() } : {}),
      });
      this.showRepayModal.set(false);
      this.repayRef = '';
      this.toasts.show('Repayment allocated across fines, interest, and principal!');
      await this.loadLoans(groupId, this.statusFilter());
    } catch {
      this.toasts.show('Repayment failed — ensure amount does not exceed balance', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async submitFine(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    const loan = this.selectedLoan();
    if (!groupId || !loan) return;
    this.busy.set(true);
    try {
      await this.api.assessLoanFine(groupId, loan.id, {
        idempotencyKey: crypto.randomUUID(),
        amount: String(this.fineAmount),
        reason: this.fineReason.trim(),
      });
      this.showFineModal.set(false);
      this.toasts.show('Late fine posted to Receivables (1200) & Fine Income (4100)');
      await this.loadLoans(groupId, this.statusFilter());
    } catch {
      this.toasts.show('Failed to assess fine', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  private async loadLoans(groupId: string, status: string): Promise<void> {
    const list = await this.api.listLoans(groupId, status === 'ALL' ? undefined : status);
    this.loans.set(list);
    const currentSel = this.selectedLoan();
    if (currentSel) {
      this.selectedLoan.set(list.find(l => l.id === currentSel.id) ?? null);
    }
  }
}
