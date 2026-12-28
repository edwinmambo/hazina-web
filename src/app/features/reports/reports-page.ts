import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { ToastService } from '../../core/services/toast-service';
import { MoneyDisplay } from '../../shared/components/money-display';
import type {
  MemberRecord,
  MemberStatementReport,
  TrialBalanceReport,
} from '../../shared/models/api.models';

@Component({
  selector: 'app-reports-page',
  imports: [FormsModule, DatePipe, MoneyDisplay],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4 no-print">
      <div>
        <h1 class="h3 fw-bold mb-1">Financial Statements &amp; Audit Exports</h1>
        <p class="text-muted small mb-0">
          Generate individual member statements or full Chama trial balance reports in CSV or
          printable PDF.
        </p>
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" (click)="exportCsv()">
          <i class="bi bi-filetype-csv me-1" aria-hidden="true"></i>Export CSV
        </button>
        <button type="button" class="btn btn-dark btn-sm" (click)="printPdf()">
          <i class="bi bi-printer me-1" aria-hidden="true"></i>Print / Save PDF
        </button>
      </div>
    </div>

    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 no-print">
      <div class="btn-group" role="group" aria-label="Report scope">
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="mode() === 'member'"
          [class.btn-outline-primary]="mode() !== 'member'"
          (click)="mode.set('member')">
          Individual Member Statement
        </button>
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="mode() === 'group'"
          [class.btn-outline-primary]="mode() !== 'group'"
          (click)="mode.set('group')">
          Group Trial Balance Statement
        </button>
      </div>

      @if (mode() === 'member') {
        <div class="d-flex align-items-center gap-2">
          <label for="statementMemberSelect" class="small text-muted fw-semibold">Member:</label>
          <select
            id="statementMemberSelect"
            class="form-select form-select-sm"
            style="min-width: 240px"
            [ngModel]="selectedMembershipId()"
            (ngModelChange)="onSelectMember($event)">
            @for (m of members(); track m.id) {
              <option [ngValue]="m.id">{{ m.user.fullName }} ({{ m.role }})</option>
            }
          </select>
        </div>
      }
    </div>

    @if (mode() === 'member' && memberStatement(); as st) {
      <div class="card border-0 shadow-sm p-4">
        <div class="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
          <div>
            <div class="text-uppercase small text-muted fw-bold">{{ st.group.name }}</div>
            <h2 class="h4 fw-bold mb-1">Member Statement — {{ st.member.fullName }}</h2>
            <div class="small text-muted">
              {{ st.member.phone }} · {{ st.member.email }} · Role: {{ st.member.role }}
            </div>
          </div>
          <div class="text-end small text-muted">
            Generated {{ st.generatedAt | date: 'medium' }}
          </div>
        </div>

        <div class="row g-3 mb-4">
          <div class="col-sm-4">
            <div class="p-3 bg-light rounded">
              <div class="small text-muted">Total Savings &amp; Welfare</div>
              <div class="h5 fw-bold text-success mb-0">
                <app-money-display [amount]="st.summary.totalSavingsAndWelfare" />
              </div>
            </div>
          </div>
          <div class="col-sm-4">
            <div class="p-3 bg-light rounded">
              <div class="small text-muted">Outstanding Loan Principal</div>
              <div class="h5 fw-bold text-warning-emphasis mb-0">
                <app-money-display [amount]="st.summary.outstandingLoanPrincipal" />
              </div>
            </div>
          </div>
          <div class="col-sm-4">
            <div class="p-3 bg-light rounded">
              <div class="small text-muted">Net Member Equity Position</div>
              <div class="h5 fw-bold mb-0">
                <app-money-display [amount]="st.summary.netPosition" />
              </div>
            </div>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table table-sm table-striped align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>Entry #</th>
                <th>Date</th>
                <th>Description</th>
                <th>Account</th>
                <th class="text-end">Amount</th>
                <th class="text-end">Running Savings</th>
                <th class="text-end">Running Loan</th>
              </tr>
            </thead>
            <tbody>
              @for (tx of st.transactions; track tx.entryNumber + tx.accountCode + tx.direction) {
                <tr>
                  <td>#{{ tx.entryNumber }}</td>
                  <td>{{ tx.postedAt | date: 'shortDate' }}</td>
                  <td>{{ tx.description }}</td>
                  <td>
                    <code>{{ tx.accountCode }}</code> ({{ tx.direction }})
                  </td>
                  <td class="text-end fw-semibold">
                    <app-money-display [amount]="tx.amount" />
                  </td>
                  <td class="text-end">
                    <app-money-display [amount]="tx.runningSavingsBalance" />
                  </td>
                  <td class="text-end">
                    <app-money-display [amount]="tx.runningLoanPrincipal" />
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }

    @if (mode() === 'group' && trialBalance(); as tb) {
      <div class="card border-0 shadow-sm p-4">
        <div class="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
          <div>
            <h2 class="h4 fw-bold mb-1">
              {{ auth.activeMembership()?.groupName }} — Trial Balance Statement
            </h2>
            <div class="small text-muted">Double-Entry General Ledger Verification</div>
          </div>
          <span class="badge text-bg-success px-3 py-2">
            {{ tb.isBalanced ? 'AUDITED & BALANCED' : 'UNBALANCED' }}
          </span>
        </div>

        <div class="table-responsive">
          <table class="table align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>Account Code</th>
                <th>Account Name</th>
                <th>Type</th>
                <th class="text-end">Total Debits</th>
                <th class="text-end">Total Credits</th>
                <th class="text-end">Closing Balance</th>
              </tr>
            </thead>
            <tbody>
              @for (acc of tb.accounts; track acc.accountId) {
                <tr>
                  <td>
                    <code>{{ acc.code }}</code>
                  </td>
                  <td class="fw-semibold">{{ acc.name }}</td>
                  <td>{{ acc.type }}</td>
                  <td class="text-end"><app-money-display [amount]="acc.debitTotal" /></td>
                  <td class="text-end"><app-money-display [amount]="acc.creditTotal" /></td>
                  <td class="text-end fw-bold"><app-money-display [amount]="acc.balance" /></td>
                </tr>
              }
            </tbody>
            <tfoot class="table-light fw-bold">
              <tr>
                <td colspan="3">TOTALS</td>
                <td class="text-end"><app-money-display [amount]="tb.totalDebits" /></td>
                <td class="text-end"><app-money-display [amount]="tb.totalCredits" /></td>
                <td class="text-end text-success">Dr === Cr</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    }
  `,
})
export class ReportsPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);

  // Bound automatically from ?member=... via withComponentInputBinding()
  readonly member = input<string | undefined>(undefined);

  protected readonly mode = signal<'member' | 'group'>('member');
  protected readonly members = signal<MemberRecord[]>([]);
  protected readonly selectedMembershipId = signal<string>('');
  protected readonly memberStatement = signal<MemberStatementReport | null>(null);
  protected readonly trialBalance = signal<TrialBalanceReport | null>(null);

  constructor() {
    effect(() => {
      const groupId = this.auth.activeGroupId();
      const queryMember = this.member();
      if (groupId) {
        void this.initialize(groupId, queryMember);
      }
    });
  }

  protected async onSelectMember(membershipId: string): Promise<void> {
    this.selectedMembershipId.set(membershipId);
    const groupId = this.auth.activeGroupId();
    if (groupId && membershipId) {
      const st = await this.api.getMemberStatement(groupId, membershipId);
      this.memberStatement.set(st);
    }
  }

  protected async exportCsv(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      const isMember = this.mode() === 'member' && this.selectedMembershipId();
      const csvText = isMember
        ? await this.api.downloadMemberCsv(groupId, this.selectedMembershipId())
        : await this.api.downloadGroupCsv(groupId);
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = isMember ? 'hazina-member-statement.csv' : 'hazina-group-ledger.csv';
      link.click();
      URL.revokeObjectURL(url);
      this.toasts.show('CSV statement downloaded');
    } catch {
      this.toasts.show('Failed to export CSV statement', 'danger');
    }
  }

  protected printPdf(): void {
    window.print();
  }

  private async initialize(groupId: string, queryMember?: string): Promise<void> {
    const [members, tb] = await Promise.all([
      this.api.listMembers(groupId),
      this.api.getTrialBalance(groupId),
    ]);
    this.members.set(members);
    this.trialBalance.set(tb);

    const targetId =
      queryMember && members.some(m => m.id === queryMember)
        ? queryMember
        : (this.auth.activeMembership()?.membershipId ?? members[0]?.id ?? '');

    this.selectedMembershipId.set(targetId);
    if (targetId) {
      const st = await this.api.getMemberStatement(groupId, targetId);
      this.memberStatement.set(st);
    }
  }
}
