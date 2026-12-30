export type GroupRole = 'CHAIR' | 'TREASURER' | 'SECRETARY' | 'MEMBER';
export type CollectionChannelType = 'SEND_MONEY' | 'POCHI' | 'TILL' | 'PAYBILL';
export type CustomRolePermission =
  'MANAGE_CHAMA' | 'MANAGE_MEMBERS' | 'MANAGE_FINANCES' | 'RECORD_MEETINGS';

export interface CustomRoleRecord {
  id: string;
  groupId: string;
  name: string;
  description: string | null;
  permissions: CustomRolePermission[];
}
export type RuleFrequency =
  | 'DAILY'
  | 'WEEKLY'
  | 'BIWEEKLY'
  | 'THRICE_MONTHLY'
  | 'MONTHLY'
  | 'QUARTERLY'
  | 'SEMI_ANNUAL'
  | 'YEARLY'
  | 'AD_HOC'
  | 'ONE_OFF'
  | 'CUSTOM';
export type CustomIntervalUnit =
  'DAYS' | 'WEEKS' | 'MONTHS' | 'YEARS' | 'TIMES_PER_WEEK' | 'TIMES_PER_MONTH' | 'TIMES_PER_YEAR';

export interface UserProfile {
  id: string;
  email: string;
  phone: string;
  fullName: string;
  preferredChannel?: 'WHATSAPP' | 'SMS';
  createdAt: string;
}

export interface AuthMembership {
  membershipId: string;
  groupId: string;
  groupName: string;
  groupSlug: string;
  currency: string;
  role: GroupRole;
  extraRoles?: GroupRole[];
  customRoleId?: string | null;
  customRoleName?: string | null;
  customPermissions?: CustomRolePermission[];
  isAssistant?: boolean;
  enableLoans?: boolean;
  collectionChannelType?: CollectionChannelType;
  collectionChannelNumber?: string | null;
  collectionAccountRef?: string | null;
  inviteCode: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: UserProfile;
  memberships: AuthMembership[];
}

export interface GroupSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  currency: string;
  enableLoans?: boolean;
  contributionAmount: string;
  welfareAmount: string;
  contributionDayOfMonth: number;
  loanInterestRatePercent?: string;
  loanInterestType?: 'FLAT' | 'REDUCING_BALANCE';
  maxLoanMultiplier?: string;
  maxLoanAmount?: string | null;
  inviteCode: string;
  myRole: GroupRole;
  isAssistant?: boolean;
  myMembershipId: string;
  memberCount: number;
  poolBalance: string;
  totalSavings: string;
  activeLoansPrincipal: string;
}

export interface GroupDetailsResponse {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  currency: string;
  enableLoans: boolean;
  contributionAmount: string;
  welfareAmount: string;
  contributionDayOfMonth: number;
  loanInterestRatePercent: string;
  loanInterestType: 'FLAT' | 'REDUCING_BALANCE';
  maxLoanMultiplier: string;
  maxLoanAmount: string | null;
  lateFineAmount: string;
  collectionChannelType?: CollectionChannelType;
  collectionChannelNumber?: string | null;
  collectionAccountRef?: string | null;
  inviteCode: string;
  myRole: GroupRole | null;
  isAssistant: boolean;
  myMembershipId: string | null;
  memberCount: number;
}

export interface RulePeerContribution {
  membershipId: string;
  fullName: string;
  phone: string;
  role: GroupRole;
  isAssistant: boolean;
  isMe: boolean;
  isParticipating: boolean;
  handsCount?: number;
  joinedMidCycle?: boolean;
  catchUpAmount?: string;
  periodExpected?: string;
  periodPaid: string;
  totalPaid: string;
  isOverdue?: boolean;
  status: 'PAID' | 'PARTIAL' | 'PENDING' | 'NOT_OPTED_IN';
}

export interface MerryGoRoundSlotRecord {
  id: string;
  roundNumber: number;
  periodLabel: string;
  recipientType: 'MEMBER' | 'OCCASION';
  membershipId: string | null;
  occasionTitle: string | null;
  recipientName: string;
  expectedAmount: string;
  status: 'UPCOMING' | 'COLLECTING' | 'PAID_OUT';
  paidOutAt: string | null;
}

export interface ContributionRuleRecord {
  id: string;
  groupId: string;
  name: string;
  description: string | null;
  amount: string;
  frequency: RuleFrequency;
  frequencyLabel?: string;
  customIntervalCount?: number | null;
  customIntervalUnit?: CustomIntervalUnit | null;
  isMandatory: boolean;
  isMerryGoRound: boolean;
  isOptInLocked: boolean;
  dueDayOfMonth?: number | null;
  gracePeriodDays?: number;
  lateFineAmount?: string;
  isPastGracePeriod?: boolean;
  currentPeriod: string;
  whatsappSummary?: string;
  myStanding: {
    isParticipating: boolean;
    handsCount?: number;
    catchUpAmount?: string;
    periodExpected?: string;
    periodContributed: string;
    totalContributed: string;
    periodRemaining: string;
    status: 'PAID' | 'PARTIAL' | 'PENDING' | 'NOT_OPTED_IN';
  };
  potSummary: {
    participantCount: number;
    totalHands?: number;
    paidHandsCount?: number;
    totalActiveMembers: number;
    expectedPerRound: string;
    currentPeriodCollected: string;
    totalCollectedAllTime: string;
  };
  memberContributions: RulePeerContribution[];
  slots: MerryGoRoundSlotRecord[];
}

export interface DashboardOverview {
  group: {
    id: string;
    name: string;
    currency: string;
    inviteCode: string;
    memberCount: number;
    contributionAmount: string;
    welfareAmount: string;
  };
  kpis: {
    poolBalance: string;
    loansReceivable: string;
    finesReceivable: string;
    memberSavings: string;
    welfareFund: string;
    interestIncome: string;
    fineIncome: string;
    operatingExpenses: string;
    collectionRatePercent: number;
    overdueMembersCount: number;
    activeLoansCount: number;
    pendingLoansCount: number;
    isLedgerBalanced: boolean;
  };
  charts: {
    monthlyTrends: {
      periodMonth: string;
      contributions: string;
      disbursements: string;
      repayments: string;
      expenses: string;
    }[];
    assetAllocation: {
      label: string;
      code: string;
      amount: string;
    }[];
  };
  arrears: {
    periodMonth: string;
    expectedPerMember: string;
    totalExpected: string;
    totalCollected: string;
    collectionRatePercent: number;
    activeMembersCount: number;
    compliantMembersCount: number;
    overdueMembersCount: number;
    membersInArrears: ArrearsMemberRow[];
    allMembers: ArrearsMemberRow[];
  };
  recentEntries: JournalEntryRecord[];
}

export interface ArrearsMemberRow {
  membershipId: string;
  role: GroupRole;
  user: { id: string; fullName: string; phone: string; email: string };
  expectedAmount: string;
  paidAmount: string;
  shortfallAmount: string;
  isCompliant: boolean;
}

export interface MemberRecord {
  id: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  extraRoles?: GroupRole[];
  customRoleId?: string | null;
  customRole?: CustomRoleRecord | null;
  isAssistant?: boolean;
  roleLabel?: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'LEFT';
  joinedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    isPlaceholder?: boolean;
  };
  balances: {
    savings: string;
    welfare: string;
    totalEquity: string;
    loanPrincipal: string;
    unpaidFines: string;
  };
}

export interface InviteRecord {
  id: string;
  phone: string;
  invitedName: string | null;
  role: GroupRole;
  code: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface ContributionRecord {
  id: string;
  membershipId: string;
  ruleId?: string | null;
  rule?: { id: string; name: string; frequency: RuleFrequency } | null;
  category: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND';
  amount: string;
  periodMonth: string;
  paymentMethod: 'CASH' | 'MPESA' | 'BANK_TRANSFER';
  externalRef: string | null;
  notes: string | null;
  paidAt: string;
  membership: {
    id: string;
    role: GroupRole;
    user: { id: string; fullName: string; phone: string; email: string };
  };
  recordedBy: { id: string; fullName: string };
}

export interface PaymentTransactionRecord {
  id: string;
  purpose: 'CONTRIBUTION' | 'LOAN_REPAYMENT';
  phone: string;
  amount: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  checkoutRequestId: string | null;
  mpesaReceiptNumber: string | null;
  resultDesc: string | null;
  createdAt: string;
  completedAt: string | null;
  membership: {
    id: string;
    role: GroupRole;
    user: { id: string; fullName: string; phone: string };
  };
}

export interface LoanInstallment {
  installmentNumber: number;
  dueDate: string;
  principalDue: string;
  interestDue: string;
  totalDue: string;
  remainingPrincipalAfter: string;
}

export interface LoanRecord {
  id: string;
  borrowerMembershipId: string;
  principalAmount: string;
  interestRatePercent: string;
  interestType: 'FLAT' | 'REDUCING_BALANCE';
  totalInterestAmount: string;
  totalPayableAmount: string;
  amountPaid: string;
  finesAccrued: string;
  finesPaid: string;
  outstandingBalance: string;
  termMonths: number;
  purpose: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'REPAID' | 'DEFAULTED';
  rejectionReason: string | null;
  requestedAt: string;
  disbursedAt: string | null;
  dueDate: string | null;
  borrower: {
    id: string;
    role: GroupRole;
    user: { id: string; fullName: string; phone: string; email: string };
  };
  repayments: {
    id: string;
    amount: string;
    principalComponent: string;
    interestComponent: string;
    fineComponent: string;
    paymentMethod: string;
    externalRef: string | null;
    paidAt: string;
  }[];
  fines: {
    id: string;
    amount: string;
    reason: string;
    assessedAt: string;
  }[];
  schedule: LoanInstallment[];
}

export interface LedgerAccountBalance {
  accountId: string;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'INCOME' | 'EXPENSE';
  normalDirection: 'DEBIT' | 'CREDIT';
  debitTotal: string;
  creditTotal: string;
  balance: string;
}

export interface TrialBalanceReport {
  groupId: string;
  generatedAt: string;
  totalDebits: string;
  totalCredits: string;
  isBalanced: boolean;
  accounts: LedgerAccountBalance[];
}

export interface JournalEntryLine {
  id: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: string;
  memo: string | null;
  account: { id: string; code: string; name: string; type: string };
  membership: {
    id: string;
    role: GroupRole;
    user: { id: string; fullName: string; phone: string };
  } | null;
}

export interface JournalEntryRecord {
  id: string;
  entryNumber: number;
  idempotencyKey: string;
  referenceType: string;
  description: string;
  reversalOfId: string | null;
  reversalReason: string | null;
  postedAt: string;
  createdBy: { id: string; fullName: string; email: string };
  reversalOf: { id: string; entryNumber: number; description: string } | null;
  reversedBy: { id: string; entryNumber: number; reversalReason: string; postedAt: string } | null;
  lines: JournalEntryLine[];
}

export interface MemberStatementReport {
  group: { id: string; name: string; currency: string };
  member: {
    membershipId: string;
    role: GroupRole;
    joinedAt: string;
    id: string;
    fullName: string;
    email: string;
    phone: string;
  };
  summary: {
    totalSavingsAndWelfare: string;
    outstandingLoanPrincipal: string;
    unpaidFines: string;
    netPosition: string;
  };
  generatedAt: string;
  transactions: {
    entryNumber: number;
    postedAt: string;
    referenceType: string;
    description: string;
    accountCode: string;
    accountName: string;
    direction: 'DEBIT' | 'CREDIT';
    amount: string;
    runningSavingsBalance: string;
    runningLoanPrincipal: string;
    runningFinesBalance: string;
  }[];
}
