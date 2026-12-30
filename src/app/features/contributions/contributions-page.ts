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
  ContributionRuleRecord,
  MemberRecord,
  PaymentTransactionRecord,
} from '../../shared/models/api.models';

@Component({
  selector: 'app-contributions-page',
  imports: [FormsModule, DatePipe, MoneyDisplay],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">Chama Contribution Pots &amp; M-Pesa</h1>
        <p class="text-muted small mb-0">
          See your contribution standing, inspect every member’s contributions per pot, manage
          Merry-Go-Round turns, and self-prompt M-Pesa payments.
        </p>
      </div>

      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary btn-sm" (click)="openSelfPromptModal()">
          <i class="bi bi-phone-vibrate me-1" aria-hidden="true"></i>Prompt M-Pesa Contribution
        </button>

        @if (auth.isTreasurer()) {
          <button
            type="button"
            class="btn btn-outline-primary btn-sm"
            (click)="showRecordModal.set(true)">
            <i class="bi bi-plus-circle me-1" aria-hidden="true"></i>Treasurer: Record Payment
          </button>
        }
      </div>
    </div>

    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div class="btn-group" role="group" aria-label="Contributions view selector">
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="activeTab() === 'pots'"
          [class.btn-outline-primary]="activeTab() !== 'pots'"
          (click)="activeTab.set('pots')">
          Contribution Pots &amp; Peers ({{ rules().length }})
        </button>
        <button
          type="button"
          class="btn btn-sm"
          [class.btn-primary]="activeTab() === 'contributions'"
          [class.btn-outline-primary]="activeTab() !== 'contributions'"
          (click)="activeTab.set('contributions')">
          Posted Ledger Feed ({{ contributions().length }})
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

    @if (activeTab() === 'pots') {
      <div class="d-flex flex-column gap-4">
        @for (rule of rules(); track rule.id) {
          <div class="card border-0 shadow-sm">
            <div class="card-body p-4">
              <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                <div>
                  <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <h2 class="h5 fw-bold mb-0">{{ rule.name }}</h2>
                    <span class="badge text-bg-light border">
                      {{ rule.frequencyLabel ?? rule.frequency }}
                    </span>
                    <span
                      class="badge"
                      [class.text-bg-primary]="rule.isMandatory"
                      [class.text-bg-warning]="!rule.isMandatory">
                      {{ rule.isMandatory ? 'Mandatory for All' : 'Optional (Opt-In)' }}
                    </span>
                    @if (rule.isMerryGoRound) {
                      <span class="badge text-bg-secondary">Merry-Go-Round</span>
                    }
                    @if (rule.dueDayOfMonth) {
                      <span class="badge text-bg-warning">
                        Due day {{ rule.dueDayOfMonth }}
                        @if (rule.gracePeriodDays) {
                          (+{{ rule.gracePeriodDays }}d grace)
                        }
                      </span>
                    }
                  </div>
                  <div class="text-muted small">
                    Target: <app-money-display [amount]="rule.amount" /> per hand ·
                    {{ rule.potSummary.participantCount }}/{{
                      rule.potSummary.totalActiveMembers
                    }}
                    members ({{ rule.potSummary.totalHands ?? rule.potSummary.participantCount }}
                    hands)
                  </div>
                </div>

                <div class="d-flex flex-wrap align-items-center gap-2">
                  @if (auth.isTreasurer()) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      (click)="copyWhatsappSummary(rule)">
                      <i class="bi bi-whatsapp me-1" aria-hidden="true"></i>Copy WhatsApp
                    </button>
                  }
                  @if (
                    (auth.isChair() || auth.isTreasurer()) &&
                    rule.lateFineAmount &&
                    rule.lateFineAmount !== '0.00'
                  ) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-warning"
                      [disabled]="busy()"
                      (click)="applyLateFines(rule)">
                      Apply Fines (<app-money-display [amount]="rule.lateFineAmount" />)
                    </button>
                  }
                  @if (auth.isChair()) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-primary"
                      (click)="openHandsModal(rule)">
                      Hands / Mid-Cycle
                    </button>
                  }
                  @if (!rule.isMandatory && !rule.isOptInLocked) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      (click)="toggleOptIn(rule)">
                      {{ rule.myStanding.isParticipating ? 'Opt Out' : 'Opt In' }}
                    </button>
                  }
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    (click)="openSelfPromptModal(rule)">
                    Contribute to Pot
                  </button>
                </div>
              </div>

              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <div class="p-3 bg-light rounded-3">
                    <div class="text-muted small">My Contribution (This Period / All-Time)</div>
                    <div class="h5 fw-bold mb-0">
                      <app-money-display [amount]="rule.myStanding.periodContributed" />
                      <span class="text-muted fs-6 fw-normal">
                        / Total: <app-money-display [amount]="rule.myStanding.totalContributed" />
                      </span>
                    </div>
                  </div>
                </div>
                <div class="col-md-6">
                  <div class="p-3 bg-light rounded-3">
                    <div class="text-muted small">Group Pot Collected (Current Period)</div>
                    <div class="h5 fw-bold mb-0">
                      <app-money-display [amount]="rule.potSummary.currentPeriodCollected" />
                      <span class="text-muted fs-6 fw-normal">
                        of <app-money-display [amount]="rule.potSummary.expectedPerRound" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Peer Transparency Table -->
              <h3 class="h6 fw-bold small text-uppercase text-muted mb-2">
                All Members’ Contributions Towards {{ rule.name }}
              </h3>
              <div class="table-responsive mb-3">
                <table class="table table-sm table-hover align-middle mb-0 small">
                  <thead class="table-light">
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th class="text-end">This Period</th>
                      <th class="text-end">Total Contributed</th>
                      <th class="text-end">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (peer of rule.memberContributions; track peer.membershipId) {
                      <tr [class.table-primary]="peer.isMe">
                        <td class="fw-semibold">
                          {{ peer.fullName }}
                          @if (peer.isMe) {
                            <span class="badge text-bg-primary ms-1">You</span>
                          }
                          @if ((peer.handsCount ?? 1) > 1) {
                            <span class="badge text-bg-dark ms-1"
                              >{{ peer.handsCount }}x Hands</span
                            >
                          }
                          @if (peer.joinedMidCycle) {
                            <span class="badge text-bg-info ms-1">
                              Mid-Cycle
                              @if (peer.catchUpAmount && peer.catchUpAmount !== '0.00') {
                                (+<app-money-display [amount]="peer.catchUpAmount" />)
                              }
                            </span>
                          }
                        </td>
                        <td>{{ peer.isAssistant ? 'Assistant ' + peer.role : peer.role }}</td>
                        <td class="text-end"><app-money-display [amount]="peer.periodPaid" /></td>
                        <td class="text-end fw-semibold">
                          <app-money-display [amount]="peer.totalPaid" />
                        </td>
                        <td class="text-end">
                          <span
                            class="badge"
                            [class.text-bg-success]="peer.status === 'PAID'"
                            [class.text-bg-warning]="peer.status === 'PARTIAL'"
                            [class.text-bg-secondary]="peer.status === 'NOT_OPTED_IN'"
                            [class.text-bg-light]="peer.status === 'PENDING'">
                            {{ peer.status }}
                          </span>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Merry-Go-Round & Special Occasions Schedule -->
              @if (rule.isMerryGoRound && rule.slots.length > 0) {
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <h3 class="h6 fw-bold small text-uppercase text-muted mb-0">
                    Merry-Go-Round &amp; Special Occasion Turns
                  </h3>
                  @if (auth.isChair()) {
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-primary"
                      [disabled]="busy()"
                      (click)="ballotShuffle(rule)">
                      <i class="bi bi-shuffle me-1" aria-hidden="true"></i>Ballot Shuffle Unpaid
                      Turns
                    </button>
                  }
                </div>
                <div class="table-responsive">
                  <table class="table table-sm align-middle mb-0 small">
                    <thead class="table-light">
                      <tr>
                        <th>Round</th>
                        <th>Period</th>
                        <th>Recipient / Special Occasion</th>
                        <th class="text-end">Expected Pot</th>
                        <th class="text-end">Status / Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (slot of rule.slots; track slot.id) {
                        <tr>
                          <td class="fw-semibold">#{{ slot.roundNumber }}</td>
                          <td>{{ slot.periodLabel }}</td>
                          <td>
                            <span class="fw-semibold">{{ slot.recipientName }}</span>
                            @if (slot.recipientType === 'OCCASION') {
                              <span class="badge text-bg-info ms-1">Special Occasion</span>
                            }
                          </td>
                          <td class="text-end">
                            <app-money-display [amount]="slot.expectedAmount" />
                          </td>
                          <td class="text-end">
                            @if (slot.status === 'PAID_OUT') {
                              <span class="badge text-bg-success">PAID_OUT</span>
                            } @else {
                              <div class="d-inline-flex align-items-center gap-1">
                                <span class="badge text-bg-light border">{{ slot.status }}</span>
                                @if (auth.isChair()) {
                                  <button
                                    type="button"
                                    class="btn btn-sm btn-link py-0"
                                    (click)="selectSwapSlot(rule.id, slot.id)">
                                    {{ swapFirstSlotId() === slot.id ? 'Cancel Swap' : 'Swap' }}
                                  </button>
                                }
                                @if (auth.isTreasurer()) {
                                  <button
                                    type="button"
                                    class="btn btn-sm btn-outline-success py-0"
                                    [disabled]="busy()"
                                    (click)="disburseSlot(rule.id, slot.id)">
                                    Pay Out
                                  </button>
                                }
                              </div>
                            }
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
      </div>
    } @else if (activeTab() === 'contributions') {
      <div class="card border-0 shadow-sm">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">Date</th>
                  <th>Member</th>
                  <th>Period</th>
                  <th>Pot / Category</th>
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
                      <span class="badge text-bg-light border">
                        {{ c.rule?.name ?? c.category }}
                      </span>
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
            <h2 id="stkModalTitle" class="h6 fw-bold mb-0">Prompt Yourself &amp; Contribute</h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="showStkModal.set(false)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitStkPush()">
              @if (rules().length > 0) {
                <div class="mb-3">
                  <label for="stkRuleSelect" class="form-label fw-semibold">
                    Select Contribution Pot
                  </label>
                  <select
                    id="stkRuleSelect"
                    class="form-select"
                    name="stkRuleId"
                    [(ngModel)]="stkRuleId"
                    (ngModelChange)="onStkRuleSelect($event)">
                    @for (r of rules(); track r.id) {
                      <option [ngValue]="r.id">
                        {{ r.name }} (KES {{ r.amount }} · {{ r.frequency }})
                      </option>
                    }
                    <option value="">Custom Savings Contribution</option>
                  </select>
                </div>
              }
              <div class="mb-3">
                <label for="stkAmountInput" class="form-label fw-semibold">
                  Amount You Are Giving (KES)
                </label>
                <input
                  id="stkAmountInput"
                  type="number"
                  class="form-control"
                  name="stkAmount"
                  [(ngModel)]="stkAmount"
                  required />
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
              <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                Send M-Pesa STK Prompt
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
            <h2 id="recordModalTitle" class="h6 fw-bold mb-0">
              Treasurer: Record Member Contribution
            </h2>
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
              @if (rules().length > 0) {
                <div class="mb-3">
                  <label for="recRuleSelect" class="form-label fw-semibold">Contribution Pot</label>
                  <select
                    id="recRuleSelect"
                    class="form-select"
                    name="recRuleId"
                    [(ngModel)]="recRuleId"
                    (ngModelChange)="onRecRuleSelect($event)">
                    @for (r of rules(); track r.id) {
                      <option [ngValue]="r.id">{{ r.name }} (KES {{ r.amount }})</option>
                    }
                    <option value="">General Savings / Dues</option>
                  </select>
                </div>
              }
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

    @if (handsModalRule(); as targetRule) {
      <div
        class="modal-backdrop-custom"
        role="dialog"
        aria-modal="true"
        aria-labelledby="handsModalTitle">
        <div class="card shadow-lg border-0" style="width: 100%; max-width: 460px">
          <div class="card-header bg-white d-flex justify-content-between align-items-center py-3">
            <h2 id="handsModalTitle" class="h5 mb-0 fw-bold">
              Manage Hands &amp; Mid-Cycle · {{ targetRule.name }}
            </h2>
            <button
              type="button"
              class="btn-close"
              aria-label="Close modal"
              (click)="handsModalRule.set(null)"></button>
          </div>
          <div class="card-body p-4">
            <form (ngSubmit)="submitHandsModal()">
              <div class="mb-3">
                <label for="handsMemberSelect" class="form-label fw-semibold">Select Member</label>
                <select
                  id="handsMemberSelect"
                  class="form-select"
                  name="handsMembershipId"
                  [(ngModel)]="handsMembershipId">
                  @for (p of targetRule.memberContributions; track p.membershipId) {
                    <option [ngValue]="p.membershipId">
                      {{ p.fullName }} ({{ p.handsCount ?? 1 }}x hand · {{ p.status }})
                    </option>
                  }
                </select>
              </div>
              <div class="mb-3">
                <label for="handsCountInput" class="form-label fw-semibold">
                  Number of Hands / Slots (1–10)
                </label>
                <input
                  id="handsCountInput"
                  type="number"
                  min="1"
                  max="10"
                  class="form-control"
                  name="handsCountValue"
                  [(ngModel)]="handsCountValue"
                  required />
              </div>
              <div class="form-check form-switch mb-3">
                <input
                  id="midCycleJoinSwitch"
                  class="form-check-input"
                  type="checkbox"
                  name="handsIsMidCycle"
                  [(ngModel)]="handsIsMidCycle" />
                <label for="midCycleJoinSwitch" class="form-check-label small fw-semibold">
                  Admit as mid-cycle joiner (auto-computes catch-up from paid rounds)
                </label>
              </div>
              @if (handsIsMidCycle) {
                <div class="mb-3">
                  <label for="handsCatchUpInput" class="form-label small fw-semibold">
                    Custom Catch-Up Balance (KES, optional)
                  </label>
                  <input
                    id="handsCatchUpInput"
                    type="text"
                    class="form-control"
                    name="handsCatchUpText"
                    [(ngModel)]="handsCatchUpText"
                    placeholder="Leave blank for automatic catch-up" />
                </div>
              }
              <button type="submit" class="btn btn-primary w-100" [disabled]="busy()">
                {{ handsIsMidCycle ? 'Admit Mid-Cycle' : 'Save Member Hands' }}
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
export class ContributionsPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);
  private readonly toasts = inject(ToastService);

  protected readonly activeTab = signal<'pots' | 'contributions' | 'mpesa' | 'arrears'>('pots');
  protected readonly filterMonth = signal('2026-12');
  protected readonly rules = signal<ContributionRuleRecord[]>([]);
  protected readonly contributions = signal<ContributionRecord[]>([]);
  protected readonly payments = signal<PaymentTransactionRecord[]>([]);
  protected readonly arrears = signal<ArrearsMemberRow[]>([]);
  protected readonly members = signal<MemberRecord[]>([]);

  protected readonly showStkModal = signal(false);
  protected readonly showRecordModal = signal(false);
  protected readonly handsModalRule = signal<ContributionRuleRecord | null>(null);
  protected readonly swapFirstSlotId = signal<string | null>(null);
  protected readonly swapRuleId = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected handsMembershipId = '';
  protected handsCountValue = 1;
  protected handsIsMidCycle = false;
  protected handsCatchUpText = '';

  protected stkRuleId = '';
  protected stkAmount = 1000;
  protected stkCategory: 'MONTHLY_DUES' | 'MERRY_GO_ROUND' | 'SPECIAL_FUND' = 'MONTHLY_DUES';
  protected stkAutoComplete = true;

  protected recMembershipId = '';
  protected recRuleId = '';
  protected recAmount = 1000;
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

  protected openSelfPromptModal(rule?: ContributionRuleRecord): void {
    const chosen = rule ?? this.rules()[0];
    if (chosen) {
      this.stkRuleId = chosen.id;
      this.stkAmount = Number(chosen.amount) || 1000;
      this.stkCategory = chosen.isMerryGoRound ? 'MERRY_GO_ROUND' : 'MONTHLY_DUES';
    }
    this.showStkModal.set(true);
  }

  protected onStkRuleSelect(ruleId: string): void {
    const chosen = this.rules().find(r => r.id === ruleId);
    if (chosen) {
      this.stkAmount = Number(chosen.amount) || 1000;
      this.stkCategory = chosen.isMerryGoRound ? 'MERRY_GO_ROUND' : 'MONTHLY_DUES';
    }
  }

  protected onRecRuleSelect(ruleId: string): void {
    const chosen = this.rules().find(r => r.id === ruleId);
    if (chosen) {
      this.recAmount = Number(chosen.amount) || 1000;
      this.recCategory = chosen.isMerryGoRound ? 'MERRY_GO_ROUND' : 'MONTHLY_DUES';
    }
  }

  protected async toggleOptIn(rule: ContributionRuleRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    try {
      const next = !rule.myStanding.isParticipating;
      await this.api.toggleRuleOptIn(groupId, rule.id, next);
      this.toasts.show(next ? `Opted into ${rule.name}` : `Opted out of ${rule.name}`);
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Could not update opt-in standing', 'danger');
    }
  }

  protected async copyWhatsappSummary(rule: ContributionRuleRecord): Promise<void> {
    const text =
      rule.whatsappSummary?.trim() ||
      `*${rule.name}* (${rule.currentPeriod})\nPot: KES ${rule.potSummary.currentPeriodCollected} / KES ${rule.potSummary.expectedPerRound}`;
    try {
      await navigator.clipboard.writeText(text);
      this.toasts.show('WhatsApp pot summary copied to clipboard!');
    } catch {
      this.toasts.show(text, 'info');
    }
  }

  protected async applyLateFines(rule: ContributionRuleRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.busy.set(true);
    try {
      const res = await this.api.applyRuleLateFines(groupId, rule.id, true);
      if (res.assessedCount > 0) {
        this.toasts.show(`Posted late fines for ${res.assessedCount} unpaid member(s) to ledger!`);
      } else if (res.skippedAlreadyFinedCount > 0) {
        this.toasts.show('Overdue members were already fined for this period.', 'info');
      } else {
        this.toasts.show('No unpaid members to fine for this period!', 'info');
      }
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Could not apply late fines', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected openHandsModal(rule: ContributionRuleRecord): void {
    const first = rule.memberContributions[0];
    this.handsMembershipId = first?.membershipId ?? '';
    this.handsCountValue = first?.handsCount ?? 1;
    this.handsIsMidCycle = first?.status === 'NOT_OPTED_IN';
    this.handsCatchUpText = '';
    this.handsModalRule.set(rule);
  }

  protected async submitHandsModal(): Promise<void> {
    const groupId = this.auth.activeGroupId();
    const rule = this.handsModalRule();
    if (!groupId || !rule || !this.handsMembershipId) return;
    this.busy.set(true);
    try {
      const count = Math.min(10, Math.max(1, Number(this.handsCountValue) || 1));
      if (this.handsIsMidCycle) {
        await this.api.midCycleJoinRule(groupId, rule.id, {
          membershipId: this.handsMembershipId,
          handsCount: count,
          ...(this.handsCatchUpText.trim() ? { catchUpAmount: this.handsCatchUpText.trim() } : {}),
        });
        this.toasts.show(`Member admitted mid-cycle (${count} hand(s))!`);
      } else {
        await this.api.setMemberHands(groupId, rule.id, this.handsMembershipId, count);
        this.toasts.show(`Updated member to ${count} hand(s)!`);
      }
      this.handsModalRule.set(null);
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Could not update member hands', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async ballotShuffle(rule: ContributionRuleRecord): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.busy.set(true);
    try {
      await this.api.ballotShuffleRule(groupId, rule.id);
      this.toasts.show('Unpaid member turns ballot-shuffled!');
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Ballot shuffle failed', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async selectSwapSlot(ruleId: string, slotId: string): Promise<void> {
    const current = this.swapFirstSlotId();
    if (!current || this.swapRuleId() !== ruleId) {
      this.swapRuleId.set(ruleId);
      this.swapFirstSlotId.set(slotId);
      this.toasts.show('Select a second unpaid turn to swap payout positions', 'info');
      return;
    }
    if (current === slotId) {
      this.swapFirstSlotId.set(null);
      return;
    }

    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.busy.set(true);
    try {
      await this.api.swapRuleSlots(groupId, ruleId, current, slotId);
      this.swapFirstSlotId.set(null);
      this.toasts.show('Merry-Go-Round turns swapped!');
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Could not swap turns', 'danger');
    } finally {
      this.busy.set(false);
    }
  }

  protected async disburseSlot(ruleId: string, slotId: string): Promise<void> {
    const groupId = this.auth.activeGroupId();
    if (!groupId) return;
    this.busy.set(true);
    try {
      await this.api.disburseRuleSlot(groupId, ruleId, slotId);
      this.toasts.show('Round payout posted to double-entry ledger!');
      await this.loadData(groupId, this.filterMonth());
    } catch {
      this.toasts.show('Could not disburse round payout — check pool liquidity', 'danger');
    } finally {
      this.busy.set(false);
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
        ...(this.stkRuleId ? { ruleId: this.stkRuleId } : {}),
        contributionCategory: this.stkCategory,
        periodMonth: this.filterMonth(),
        autoCompleteMock: this.stkAutoComplete,
      });
      this.showStkModal.set(false);
      this.toasts.show(
        this.stkAutoComplete
          ? 'M-Pesa STK Push reconciled & posted to Chama pot!'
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
        ...(this.recRuleId ? { ruleId: this.recRuleId } : {}),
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
    const [rules, contribs, payments, dash, members] = await Promise.all([
      this.api.listRules(groupId),
      this.api.listContributions(groupId, { periodMonth: month }),
      this.api.listPayments(groupId),
      this.api.getDashboard(groupId, month),
      this.api.listMembers(groupId),
    ]);
    this.rules.set(rules);
    this.contributions.set(contribs.items);
    this.payments.set(payments);
    this.arrears.set(dash.arrears.membersInArrears);
    this.members.set(members);
    if (!this.recMembershipId && members.length > 0) {
      this.recMembershipId = members[0].id;
    }
    if (!this.recRuleId && rules.length > 0) {
      this.recRuleId = rules[0].id;
      this.recAmount = Number(rules[0].amount) || 1000;
    }
  }
}
