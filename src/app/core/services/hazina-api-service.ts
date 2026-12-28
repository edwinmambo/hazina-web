import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import type {
  ContributionRecord,
  DashboardOverview,
  GroupRole,
  GroupSummary,
  InviteRecord,
  JournalEntryRecord,
  LoanRecord,
  MemberRecord,
  MemberStatementReport,
  PaymentTransactionRecord,
  TrialBalanceReport,
} from '../../shared/models/api.models';

@Injectable({ providedIn: 'root' })
export class HazinaApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  listMyGroups(): Promise<GroupSummary[]> {
    return firstValueFrom(this.http.get<GroupSummary[]>(`${this.base}/groups`));
  }

  createGroup(payload: {
    name: string;
    description?: string;
    contributionAmount: string;
    welfareAmount: string;
  }): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups`, payload));
  }

  joinGroup(inviteCode: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/join`, { inviteCode }));
  }

  getDashboard(groupId: string, periodMonth?: string): Promise<DashboardOverview> {
    const query = periodMonth ? `?periodMonth=${encodeURIComponent(periodMonth)}` : '';
    return firstValueFrom(
      this.http.get<DashboardOverview>(`${this.base}/groups/${groupId}/reports/dashboard${query}`)
    );
  }

  listMembers(groupId: string): Promise<MemberRecord[]> {
    return firstValueFrom(this.http.get<MemberRecord[]>(`${this.base}/groups/${groupId}/members`));
  }

  listInvites(groupId: string): Promise<InviteRecord[]> {
    return firstValueFrom(this.http.get<InviteRecord[]>(`${this.base}/groups/${groupId}/invites`));
  }

  createInvite(
    groupId: string,
    payload: { phone: string; invitedName?: string; role: GroupRole }
  ): Promise<InviteRecord> {
    return firstValueFrom(
      this.http.post<InviteRecord>(`${this.base}/groups/${groupId}/invites`, payload)
    );
  }

  updateMemberRole(groupId: string, membershipId: string, role: GroupRole): Promise<unknown> {
    return firstValueFrom(
      this.http.patch(`${this.base}/groups/${groupId}/members/${membershipId}/role`, { role })
    );
  }

  listContributions(
    groupId: string,
    params: { periodMonth?: string; paymentMethod?: string } = {}
  ): Promise<{ items: ContributionRecord[]; meta: { total: number } }> {
    const search = new URLSearchParams({ limit: '50' });
    if (params.periodMonth) search.set('periodMonth', params.periodMonth);
    if (params.paymentMethod) search.set('paymentMethod', params.paymentMethod);
    return firstValueFrom(
      this.http.get<{ items: ContributionRecord[]; meta: { total: number } }>(
        `${this.base}/groups/${groupId}/contributions?${search.toString()}`
      )
    );
  }

  recordContribution(
    groupId: string,
    payload: {
      idempotencyKey: string;
      membershipId: string;
      category: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND';
      amount: string;
      periodMonth: string;
      paymentMethod: 'CASH' | 'MPESA' | 'BANK_TRANSFER';
      externalRef?: string;
      notes?: string;
    }
  ): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/${groupId}/contributions`, payload));
  }

  listPayments(groupId: string): Promise<PaymentTransactionRecord[]> {
    return firstValueFrom(
      this.http.get<PaymentTransactionRecord[]>(`${this.base}/groups/${groupId}/payments`)
    );
  }

  initiateStkPush(
    groupId: string,
    payload: {
      idempotencyKey: string;
      membershipId?: string;
      phone?: string;
      amount: string;
      purpose: 'CONTRIBUTION' | 'LOAN_REPAYMENT';
      contributionCategory?: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND';
      periodMonth?: string;
      targetLoanId?: string;
      autoCompleteMock?: boolean;
    }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/payments/stk-push`, payload)
    );
  }

  simulateMpesaCallback(
    groupId: string,
    paymentId: string,
    outcome: 'SUCCESS' | 'CANCELLED'
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/payments/${paymentId}/simulate-callback`, {
        outcome,
      })
    );
  }

  listLoans(groupId: string, status?: string): Promise<LoanRecord[]> {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    return firstValueFrom(
      this.http.get<LoanRecord[]>(`${this.base}/groups/${groupId}/loans${query}`)
    );
  }

  requestLoan(
    groupId: string,
    payload: {
      idempotencyKey: string;
      borrowerMembershipId?: string;
      principalAmount: string;
      termMonths: number;
      purpose: string;
    }
  ): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/${groupId}/loans`, payload));
  }

  reviewLoan(
    groupId: string,
    loanId: string,
    payload: { action: 'APPROVE' | 'REJECT'; rejectionReason?: string }
  ): Promise<LoanRecord> {
    return firstValueFrom(
      this.http.patch<LoanRecord>(`${this.base}/groups/${groupId}/loans/${loanId}/review`, payload)
    );
  }

  disburseLoan(
    groupId: string,
    loanId: string,
    payload: { idempotencyKey: string; externalRef?: string }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/loans/${loanId}/disburse`, payload)
    );
  }

  recordLoanRepayment(
    groupId: string,
    loanId: string,
    payload: {
      idempotencyKey: string;
      amount: string;
      paymentMethod: 'CASH' | 'MPESA' | 'BANK_TRANSFER';
      externalRef?: string;
    }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/loans/${loanId}/repayments`, payload)
    );
  }

  assessLoanFine(
    groupId: string,
    loanId: string,
    payload: { idempotencyKey: string; amount: string; reason: string }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/loans/${loanId}/fines`, payload)
    );
  }

  getTrialBalance(groupId: string): Promise<TrialBalanceReport> {
    return firstValueFrom(
      this.http.get<TrialBalanceReport>(`${this.base}/groups/${groupId}/ledger/trial-balance`)
    );
  }

  listJournalEntries(
    groupId: string,
    params: { page?: number; referenceType?: string } = {}
  ): Promise<{
    items: JournalEntryRecord[];
    meta: { page: number; total: number; totalPages: number };
  }> {
    const search = new URLSearchParams({
      page: String(params.page ?? 1),
      limit: '30',
    });
    if (params.referenceType) search.set('referenceType', params.referenceType);
    return firstValueFrom(
      this.http.get<{
        items: JournalEntryRecord[];
        meta: { page: number; total: number; totalPages: number };
      }>(`${this.base}/groups/${groupId}/ledger/entries?${search.toString()}`)
    );
  }

  postManualEntry(
    groupId: string,
    payload: {
      idempotencyKey: string;
      referenceType: 'EXPENSE' | 'PAYOUT' | 'MANUAL_ADJUSTMENT';
      description: string;
      lines: {
        accountCode: string;
        direction: 'DEBIT' | 'CREDIT';
        amount: string;
        memo?: string;
      }[];
    }
  ): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/${groupId}/ledger/entries`, payload));
  }

  reverseJournalEntry(
    groupId: string,
    entryId: string,
    payload: { idempotencyKey: string; reason: string }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/ledger/entries/${entryId}/reverse`, payload)
    );
  }

  getMemberStatement(groupId: string, membershipId: string): Promise<MemberStatementReport> {
    return firstValueFrom(
      this.http.get<MemberStatementReport>(
        `${this.base}/groups/${groupId}/reports/statements/members/${membershipId}`
      )
    );
  }

  downloadGroupCsv(groupId: string): Promise<string> {
    return firstValueFrom(
      this.http.get(`${this.base}/groups/${groupId}/reports/statements/group?format=csv`, {
        responseType: 'text',
      })
    );
  }

  downloadMemberCsv(groupId: string, membershipId: string): Promise<string> {
    return firstValueFrom(
      this.http.get(
        `${this.base}/groups/${groupId}/reports/statements/members/${membershipId}?format=csv`,
        { responseType: 'text' }
      )
    );
  }
}
