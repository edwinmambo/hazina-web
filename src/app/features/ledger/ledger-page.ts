import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type { JournalEntryRecord, TrialBalanceReport } from '../../shared/models/api.models';

@Component({
  selector: 'app-ledger-page',
  imports: [FormsModule, DatePipe, MoneyDisplay],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Immutable Double-Entry General Ledger</h1>
        <p class="text-muted small mb-0">
          Append-only PostgreSQL journal protected by DB triggers — Treasurer corrections post
          offsetting reversals.
        </p>
      </div>

      @if (auth.isTreasurer()) {
        <button type="button" class="btn btn-primary btn-sm" (click)="showExpenseModal.set(true)">
          <i class="bi bi-receipt me-1" aria-hidden="true"></i>Treasurer: Record Group Expense
        </button>
      }
    </div>

    @if (trialBalance(); as tb) {
      <div class="card border-0 shadow-sm mb-4">
        <div
          class="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h2 class="h6 fw-bold mb-0">Chart of Accounts &amp; Trial Balance</h2>
          <div class="small">
            <span class="me-3">
              Total Debits: <strong><app-money-display [amount]="tb.totalDebits" /></strong>
            </span>
            <span class="me-3">
              Total Credits: <strong><app-money-display [amount]="tb.totalCredits" /></strong>
            </span>
            <span
              class="badge"
              [class.text-bg-success]="tb.isBalanced"
              [class.text-bg-danger]="!tb.isBalanced">
              {{ tb.isBalanced ? 'IN BALANCE' : 'OUT OF BALANCE' }}
            </span>
          </div>
        </div>
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-sm align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">Code</th>
                  <th>Account Name</th>
                  <th>Category</th>
                  <th class="text-end">Debits</th>
                  <th class="text-end">Credits</th>
                  <th class="text-end pe-3">Net Balance</th>
                </tr>
              </thead>
              <tbody>
                @for (acc of tb.accounts; track acc.accountId) {
                  <tr>
                    <td class="ps-3">
                      <code>{{ acc.code }}</code>
                    </td>
                    <td class="fw-semibold">{{ acc.name }}</td>
                    <td>
                      <span class="badge text-bg-light border">{{ acc.type }}</span>
                    </td>
                    <td class="text-end"><app-money-display [amount]="acc.debitTotal" /></td>
                    <td class="text-end"><app-money-display [amount]="acc.creditTotal" /></td>
                    <td class="text-end pe-3 fw-bold">
                      <app-money-display [amount]="acc.balance" />
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    }

    <div class="card border-0 shadow-sm">
      <div class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
        <h2 class="h6 fw-bold mb-0">Posted Journal Entries ({{ entries().length }})</h2>
        <div>
          <label for="ledgerTypeFilter" class="visually-hidden">Filter by reference type</label>
          <select
            id="ledgerTypeFilter"
            class="form-select form-select-sm"
            [ngModel]="typeFilter()"
            (ngModelChange)="onTypeChange($event)">
            <option value="">All Reference Types</option>
            <option value="CONTRIBUTION">CONTRIBUTION</option>
            <option value="PAYOUT">PAYOUT</option>
            <option value="LOAN_DISBURSEMENT">LOAN_DISBURSEMENT</option>
            <option value="LOAN_REPAYMENT">LOAN_REPAYMENT</option>
            <option value="LOAN_FINE">LOAN_FINE</option>
            <option value="EXPENSE">EXPENSE</option>
            <option value="REVERSAL">REVERSAL</option>
            <option value="MANUAL_ADJUSTMENT">MANUAL_ADJUSTMENT</option>
          </select>
        </div>
      </div>

      <div class="card-body p-0">
        @for (entry of entries(); track entry.id) {
          <div class="border-bottom p-3">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
              <div>
                <span class="fw-bold me-2">Entry #{{ entry.entryNumber }}</span>
                <span class="badge text-bg-secondary me-2">{{ entry.referenceType }}</span>
                @if (entry.reversedBy) {
                  <span class="badge text-bg-danger">
                    Reversed by #{{ entry.reversedBy.entryNumber }}
                  </span>
                }
                @if (entry.reversalOf) {
                  <span class="badge text-bg-warning">
                    Reverses #{{ entry.reversalOf.entryNumber }}
                  </span>
                }
                <div class="fw-medium mt-1">{{ entry.description }}</div>
                <div class="text-muted small">
                  Posted {{ entry.postedAt | date: 'medium' }} by {{ entry.createdBy.fullName }} ·
                  Key: <code>{{ entry.idempotencyKey }}</code>
                </div>
              </div>

              @if (auth.isTreasurer() && !entry.reversedBy && entry.referenceType !== 'REVERSAL') {
                <button
                  type="button"
                  class="btn btn-sm btn-outline-danger"
                  (click)="openReverseModal(entry)">
                  <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>Reverse Entry
                </button>
              }
            </div>

            <div class="table-responsive">
              <table class="table table-sm table-bordered mb-0 small bg-white">
                <thead class="table-light">
                  <tr>
                    <th>Account</th>
                    <th>Member Attribution</th>
                    <th class="text-end">Debit</th>
                    <th class="text-end">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  @for (line of entry.lines; track line.id) {
                    <tr>
                      <td>
                        <code>{{ line.account.code }}</code> {{ line.account.name }}
                      </td>
                      <td>{{ line.membership?.user?.fullName ?? 'Group Control Account' }}</td>
                      <td class="text-end">
                        @if (line.direction === 'DEBIT') {
                          <app-money-display [amount]="line.amount" />
                        } @else {
                          <span class="text-muted">—</span>
                        }
                      </td>
                      <td class="text-end">
                        @if (line.direction === 'CREDIT') {
                          <app-money-display [amount]="line.amount" />
                        } @else {
                          <span class="text-muted">—</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      </div>
    </div>

    @if (reversingEntry(); as target) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="revModalTitle">
        <div class="card shadow-lg border-0" style="max-width: 460px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="revModalTitle" class="h6 fw-bold mb-0">
              Reverse Journal Entry #{{ target.entryNumber }}
            </h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="reversingEntry.set(null)"></button>
          </div>
          <div class="card-body p-4">
            <p class="small text-muted">
              Posted entries are never deleted. Reversing creates an immutable counter-entry with
              inverted Debit &amp; Credit lines.
            </p>
            <form (ngSubmit)="submitReversal()">
              <div class="mb-3">
                <label for="revReasonInput" class="form-label fw-semibold">
                  Audit Reason (min 5 chars)
                </label>
                <textarea
                  id="revReasonInput"
                  rows="3"
                  class="form-control"
                  name="reversalReason"
                  [(ngModel)]="reversalReason"
                  placeholder="Explain why this journal entry is being reversed..."
                  required></textarea>
              </div>
              <button type="submit" class="btn btn-danger w-100" [disabled]="busy()">
                Post Reversal Counter-Entry
              </button>
            </form>
          </div>
        </div>
      </div>
    }

    @if (showExpenseModal()) {
      <div class="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="expModalTitle">
        <div class="card shadow-lg border-0" style="max-width: 460px; width: 100%">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="expModalTitle" class="h6 fw-bold mb-0">Record Operating Expense</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showExpenseModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <p class="small text-muted">
              Debits <code>5000 Chama Operating Expenses</code> and Credits
              <code>1000 Cash &amp; M-Pesa Pool</code>.
            </p>
            <form (ngSubmit)="submitExpense()">
              <div class="mb-3">
                <label for="expDescInput" class="form-label fw-semibold">Expense Description</label>
                <input
                  id="expDescInput"
                  type="text"
                  class="form-control"
                  name="expenseDesc"
                  [(ngModel)]="expenseDesc"
                  placeholder="e.g. Monthly Bank Maintenance & Meeting Tea"
                  required />
              </div>
              <div class="mb-3">
                <label for="expAmtInput" class="form-label fw-semibold">Amount (KES)</label>
                <input
                  id="expAmtInput"
                  type="number"
                  class="form-control"
                  name="expenseAmount"
                  [(ngModel)]="expenseAmount"
                  required />
              </div>
              <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                Post Balanced Expense Entry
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
export class LedgerPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);

  protected readonly trialBalance = signal<TrialBalanceReport | null>(null);
  protected readonly entries = signal<JournalEntryRecord[]>([]);
  protected readonly typeFilter = signal('');
  protected readonly reversingEntry = signal<JournalEntryRecord | null>(null);
  protected readonly showExpenseModal = signal(false);
  protected readonly busy = signal(false);

  protected reversalReason = '';
  protected expenseDesc = '';
  protected expenseAmount = 1000;

  constructor() {
    effect(() => {
      const groupId = this.auth.activeGroupId();
      const refType = this.typeFilter();
      if (groupId) {
        void this.loadLedger(groupId, refType);
      }
    });
  }

  protected onTypeChange(val: string): void {
    this.typeFilter.set(val);
  }

  protected openReverseModal(entry: JournalEntryRecord): void {
    this.reversingEntry.set(entry);
    this.reversalReason = '';
  }

  protected async submitReversal(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    const entry = this.reversingEntry();
    if (!groupId || !entry || this.reversalReason.trim().length < 5) return;
    this.busy.set(true);
    try {
      await this.api.reverseJournalEntry(groupId, entry.id, {
        idempotencyKey: crypto.randomUUID(),
        reason: this.reversalReason.trim(),
      });
      this.reversingEntry.set(null);
      this.toasts.show(`Reversed Entry #${entry.entryNumber} with offsetting journal lines!`);
      await this.loadLedger(groupId, this.typeFilter());
    } catch {
      this.toasts.show('Could not reverse journal entry', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async submitExpense(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId || !this.expenseDesc.trim()) return;
    this.busy.set(true);
    try {
      const amt = String(this.expenseAmount);
      await this.api.postManualEntry(groupId, {
        idempotencyKey: crypto.randomUUID(),
        referenceType: 'EXPENSE',
        description: this.expenseDesc.trim(),
        lines: [
          { accountCode: '5000', direction: 'DEBIT', amount: amt },
          { accountCode: '1000', direction: 'CREDIT', amount: amt },
        ],
      });
      this.showExpenseModal.set(false);
      this.expenseDesc = '';
      this.toasts.show('Operating expense posted to double-entry ledger');
      await this.loadLedger(groupId, this.typeFilter());
    } catch {
      this.toasts.show('Failed to post expense entry', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  private async loadLedger(groupId: string, refType: string): Promise<void> {
    const [tb, journal] = await Promise.all([
      this.api.getTrialBalance(groupId),
      this.api.listJournalEntries(groupId, {
        ...(refType ? { referenceType: refType } : {}),
      }),
    ]);
    this.trialBalance.set(tb);
    this.entries.set(journal.items);
  }
}
