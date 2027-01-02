import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { resolveHazinaApiUrl } from '../config/api-url.util';
import type {
  CollectionChannelType,
  ContributionRecord,
  ContributionRuleRecord,
  CustomIntervalUnit,
  CustomRolePermission,
  CustomRoleRecord,
  DashboardOverview,
  GroupDetailsResponse,
  GroupRole,
  GroupSummary,
  InviteRecord,
  JournalEntryRecord,
  LoanRecord,
  MemberRecord,
  MemberStatementReport,
  PaymentTransactionRecord,
  RuleFrequency,
  TrialBalanceReport,
} from '../../shared/models/api.models';

@Injectable({ providedIn: 'root' })
export class HazinaApiService {
  private readonly http = inject(HttpClient);
  private get base(): string {
    return resolveHazinaApiUrl();
  }

  listMyGroups(): Promise<GroupSummary[]> {
    return firstValueFrom(this.http.get<GroupSummary[]>(`${this.base}/groups`));
  }

  getGroupDetails(groupId: string): Promise<GroupDetailsResponse> {
    return firstValueFrom(this.http.get<GroupDetailsResponse>(`${this.base}/groups/${groupId}`));
  }

  createGroup(payload: {
    name: string;
    description?: string;
    enableLoans?: boolean;
    contributionAmount?: string;
    welfareAmount?: string;
    loanInterestRatePercent?: number;
    loanInterestType?: 'FLAT' | 'REDUCING_BALANCE';
    maxLoanMultiplier?: number;
    maxLoanAmount?: string | null;
    collectionChannelType?: CollectionChannelType;
    collectionChannelNumber?: string | null;
    collectionAccountRef?: string | null;
    rules?: {
      name: string;
      amount: string;
      frequency: RuleFrequency;
      frequencyLabel?: string | null;
      customIntervalCount?: number | null;
      customIntervalUnit?: CustomIntervalUnit | null;
      isMandatory: boolean;
      isMerryGoRound: boolean;
      dueDayOfMonth?: number | null;
      gracePeriodDays?: number;
      lateFineAmount?: string;
      specialOccasions?: { occasionTitle: string; periodLabel?: string }[];
    }[];
    initialMembers?: {
      fullName: string;
      phone: string;
      role: GroupRole;
      isAssistant: boolean;
    }[];
  }): Promise<GroupDetailsResponse> {
    return firstValueFrom(this.http.post<GroupDetailsResponse>(`${this.base}/groups`, payload));
  }

  updateGroupSettings(
    groupId: string,
    payload: {
      name?: string;
      description?: string | null;
      enableLoans?: boolean;
      loanInterestRatePercent?: number;
      loanInterestType?: 'FLAT' | 'REDUCING_BALANCE';
      maxLoanMultiplier?: number;
      maxLoanAmount?: string | null;
      collectionChannelType?: CollectionChannelType;
      collectionChannelNumber?: string | null;
      collectionAccountRef?: string | null;
    }
  ): Promise<GroupDetailsResponse> {
    return firstValueFrom(
      this.http.patch<GroupDetailsResponse>(`${this.base}/groups/${groupId}/settings`, payload)
    );
  }

  joinGroup(inviteCode: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/join`, { inviteCode }));
  }

  listRules(groupId: string): Promise<ContributionRuleRecord[]> {
    return firstValueFrom(
      this.http.get<ContributionRuleRecord[]>(`${this.base}/groups/${groupId}/rules`)
    );
  }

  createRule(
    groupId: string,
    payload: {
      name: string;
      description?: string;
      amount: string;
      frequency: RuleFrequency;
      frequencyLabel?: string | null;
      customIntervalCount?: number | null;
      customIntervalUnit?: CustomIntervalUnit | null;
      isMandatory: boolean;
      isMerryGoRound: boolean;
      dueDayOfMonth?: number | null;
      gracePeriodDays?: number;
      lateFineAmount?: string;
      specialOccasions?: { occasionTitle: string; periodLabel?: string }[];
    }
  ): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/${groupId}/rules`, payload));
  }

  updateRule(
    groupId: string,
    ruleId: string,
    payload: {
      name?: string;
      amount?: string;
      frequency?: RuleFrequency;
      isMandatory?: boolean;
      isOptInLocked?: boolean;
      dueDayOfMonth?: number | null;
      gracePeriodDays?: number;
      lateFineAmount?: string;
    }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.patch(`${this.base}/groups/${groupId}/rules/${ruleId}`, payload)
    );
  }

  toggleRuleOptIn(
    groupId: string,
    ruleId: string,
    optIn: boolean,
    handsCount = 1
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/rules/${ruleId}/opt-in`, {
        optIn,
        handsCount,
      })
    );
  }

  setMemberHands(
    groupId: string,
    ruleId: string,
    membershipId: string,
    handsCount: number
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/rules/${ruleId}/hands`, {
        membershipId,
        handsCount,
      })
    );
  }

  midCycleJoinRule(
    groupId: string,
    ruleId: string,
    payload: { membershipId: string; handsCount: number; catchUpAmount?: string }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/rules/${ruleId}/mid-cycle-join`, payload)
    );
  }

  applyRuleLateFines(
    groupId: string,
    ruleId: string,
    forceBeforeGrace = true
  ): Promise<{ assessedCount: number; skippedAlreadyFinedCount: number }> {
    return firstValueFrom(
      this.http.post<{ assessedCount: number; skippedAlreadyFinedCount: number }>(
        `${this.base}/groups/${groupId}/rules/${ruleId}/apply-late-fines`,
        { forceBeforeGrace }
      )
    );
  }

  ballotShuffleRule(groupId: string, ruleId: string): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/rules/${ruleId}/ballot-shuffle`, {})
    );
  }

  swapRuleSlots(
    groupId: string,
    ruleId: string,
    slotAId: string,
    slotBId: string
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/rules/${ruleId}/swap-slots`, {
        slotAId,
        slotBId,
      })
    );
  }

  disburseRuleSlot(groupId: string, ruleId: string, slotId: string): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/rules/${ruleId}/slots/${slotId}/payout`, {
        idempotencyKey: crypto.randomUUID(),
      })
    );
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

  manualAddMember(
    groupId: string,
    payload: { fullName: string; phone: string; role: GroupRole; isAssistant: boolean }
  ): Promise<unknown> {
    return firstValueFrom(this.http.post(`${this.base}/groups/${groupId}/members/manual`, payload));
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

  listCustomRoles(groupId: string): Promise<CustomRoleRecord[]> {
    return firstValueFrom(
      this.http.get<CustomRoleRecord[]>(`${this.base}/groups/${groupId}/custom-roles`)
    );
  }

  createCustomRole(
    groupId: string,
    payload: { name: string; description?: string; permissions: CustomRolePermission[] }
  ): Promise<CustomRoleRecord> {
    return firstValueFrom(
      this.http.post<CustomRoleRecord>(`${this.base}/groups/${groupId}/custom-roles`, payload)
    );
  }

  deleteCustomRole(groupId: string, customRoleId: string): Promise<unknown> {
    return firstValueFrom(
      this.http.delete(`${this.base}/groups/${groupId}/custom-roles/${customRoleId}`)
    );
  }

  updateMemberRole(
    groupId: string,
    membershipId: string,
    role: GroupRole,
    isAssistant = false,
    extraRoles?: GroupRole[],
    customRoleId?: string | null
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.patch(`${this.base}/groups/${groupId}/members/${membershipId}/role`, {
        role,
        isAssistant,
        ...(extraRoles !== undefined ? { extraRoles } : {}),
        ...(customRoleId !== undefined ? { customRoleId } : {}),
      })
    );
  }

  recordSplitContribution(
    groupId: string,
    payload: {
      idempotencyKey: string;
      ruleId?: string;
      category?: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND';
      periodMonth: string;
      paymentMethod: 'CASH' | 'MPESA' | 'BANK_TRANSFER';
      externalRef?: string;
      notes?: string;
      allocations: { membershipId: string; amount: string; notes?: string }[];
    }
  ): Promise<unknown> {
    return firstValueFrom(
      this.http.post(`${this.base}/groups/${groupId}/contributions/split`, payload)
    );
  }

  removeMember(groupId: string, membershipId: string): Promise<unknown> {
    return firstValueFrom(
      this.http.delete(`${this.base}/groups/${groupId}/members/${membershipId}`)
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
      ruleId?: string;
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
      ruleId?: string;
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
