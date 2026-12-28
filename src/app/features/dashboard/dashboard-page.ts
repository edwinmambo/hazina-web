import { DatePipe } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { HazinaApiService } from '../../core/services/hazina-api-service';
import { DonutChart } from '../../shared/components/donut-chart';
import { MoneyDisplay } from '../../shared/components/money-display';
import { TrendChart } from '../../shared/components/trend-chart';
import type { DashboardOverview } from '../../shared/models/api.models';

@Component({
  selector: 'app-dashboard-page',
  imports: [FormsModule, RouterLink, DatePipe, MoneyDisplay, TrendChart, DonutChart],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
      <div>
        <h1 class="h3 fw-bold mb-1">
          {{ data()?.group?.name ?? 'Chama Overview' }}
        </h1>
        <p class="text-muted small mb-0">
          Real-time financial position derived directly from the double-entry general ledger.
        </p>
      </div>

      <div class="d-flex align-items-center gap-2">
        @if (auth.isChair()) {
          <a routerLink="/setup" class="btn btn-sm btn-outline-primary">
            <i class="bi bi-sliders2 me-1" aria-hidden="true"></i>Chama Rules &amp; Settings
          </a>
        }
        @if (data()?.kpis?.isLedgerBalanced) {
          <span
            class="badge text-bg-success-subtle text-success border border-success-subtle px-3 py-2">
            <i class="bi bi-check2-circle me-1" aria-hidden="true"></i>
            Ledger Balanced (Dr = Cr)
          </span>
        }
        <label for="dashPeriodSelect" class="visually-hidden">Billing Month</label>
        <input
          id="dashPeriodSelect"
          type="month"
          class="form-control form-control-sm"
          style="width: 155px"
          [ngModel]="selectedMonth()"
          (ngModelChange)="onChangeMonth($event)" />
      </div>
    </div>

    @if (loading()) {
      <div class="text-center py-5 text-muted">Loading Chama ledger analytics...</div>
    } @else if (data(); as d) {
      <div class="row g-3 mb-4">
        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100 kpi-card">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="text-muted small fw-semibold">Liquid Cash &amp; M-Pesa Pool</span>
                <span class="kpi-icon bg-success-subtle text-success">
                  <i class="bi bi-wallet2" aria-hidden="true"></i>
                </span>
              </div>
              <div class="h4 fw-bold mb-1">
                <app-money-display [amount]="d.kpis.poolBalance" [currency]="d.group.currency" />
              </div>
              <div class="text-muted small">Account 1000 · Ready for payout</div>
            </div>
          </div>
        </div>

        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100 kpi-card">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="text-muted small fw-semibold">
                  Collection Rate ({{ d.arrears.periodMonth }})
                </span>
                <span class="kpi-icon bg-primary-subtle text-primary">
                  <i class="bi bi-graph-up-arrow" aria-hidden="true"></i>
                </span>
              </div>
              <div class="h4 fw-bold mb-1">{{ d.kpis.collectionRatePercent }}%</div>
              <div
                class="progress mb-2"
                style="height: 6px"
                role="progressbar"
                aria-label="Monthly collection progress">
                <div
                  class="progress-bar bg-primary"
                  [style.width.%]="d.kpis.collectionRatePercent"></div>
              </div>
              <div class="text-muted small">
                {{ d.arrears.compliantMembersCount }}/{{ d.arrears.activeMembersCount }} paid ·
                <span class="text-danger fw-semibold"
                  >{{ d.kpis.overdueMembersCount }} overdue</span
                >
              </div>
            </div>
          </div>
        </div>

        @if (auth.enableLoans()) {
          <div class="col-sm-6 col-xl-3">
            <div class="card border-0 shadow-sm h-100 kpi-card">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="text-muted small fw-semibold">Active Loans Principal</span>
                  <span class="kpi-icon bg-warning-subtle text-warning">
                    <i class="bi bi-bank2" aria-hidden="true"></i>
                  </span>
                </div>
                <div class="h4 fw-bold mb-1">
                  <app-money-display
                    [amount]="d.kpis.loansReceivable"
                    [currency]="d.group.currency" />
                </div>
                <div class="text-muted small">
                  {{ d.kpis.activeLoansCount }} active · {{ d.kpis.pendingLoansCount }} pending
                  review
                </div>
              </div>
            </div>
          </div>
        } @else {
          <div class="col-sm-6 col-xl-3">
            <div class="card border-0 shadow-sm h-100 kpi-card">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <span class="text-muted small fw-semibold">Merry-Go-Round &amp; Kitty Pool</span>
                  <span class="kpi-icon bg-warning-subtle text-warning">
                    <i class="bi bi-arrow-repeat" aria-hidden="true"></i>
                  </span>
                </div>
                <div class="h4 fw-bold mb-1">
                  <app-money-display [amount]="d.kpis.welfareFund" [currency]="d.group.currency" />
                </div>
                <div class="text-muted small">Loans OFF · Pure rotational &amp; welfare pots</div>
              </div>
            </div>
          </div>
        }

        <div class="col-sm-6 col-xl-3">
          <div class="card border-0 shadow-sm h-100 kpi-card">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="text-muted small fw-semibold">Member Savings + Welfare</span>
                <span class="kpi-icon bg-info-subtle text-info">
                  <i class="bi bi-piggy-bank-fill" aria-hidden="true"></i>
                </span>
              </div>
              <div class="h4 fw-bold mb-1">
                <app-money-display [amount]="d.kpis.memberSavings" [currency]="d.group.currency" />
              </div>
              <div class="text-muted small">
                Welfare: <app-money-display [amount]="d.kpis.welfareFund" /> · Members:
                {{ d.group.memberCount }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-8">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white py-3 border-0">
              <h2 class="h6 fw-bold mb-0">Monthly Cashflow &amp; Payout Velocity</h2>
            </div>
            <div class="card-body pt-0">
              <app-trend-chart [series]="d.charts.monthlyTrends" />
            </div>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white py-3 border-0">
              <h2 class="h6 fw-bold mb-0">Asset Pool Allocation</h2>
            </div>
            <div class="card-body pt-0">
              <app-donut-chart [items]="d.charts.assetAllocation" />
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-5">
          <div class="card border-0 shadow-sm h-100">
            <div
              class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h2 class="h6 fw-bold mb-0">Contribution Standing ({{ d.arrears.periodMonth }})</h2>
              <a routerLink="/contributions" class="btn btn-sm btn-outline-primary">View Pots</a>
            </div>
            <div class="card-body p-0">
              @if (d.arrears.membersInArrears.length === 0) {
                <div class="p-4 text-center text-success small">
                  <i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i>
                  100% of active members are up to date for {{ d.arrears.periodMonth }}!
                </div>
              } @else {
                <div class="table-responsive">
                  <table class="table table-hover align-middle mb-0 small">
                    <thead class="table-light">
                      <tr>
                        <th class="ps-3">Member</th>
                        <th class="text-end">Paid</th>
                        <th class="text-end pe-3">Shortfall</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of d.arrears.membersInArrears; track row.membershipId) {
                        <tr>
                          <td class="ps-3">
                            <div class="fw-semibold">{{ row.user.fullName }}</div>
                            <div class="text-muted">{{ row.user.phone }}</div>
                          </td>
                          <td class="text-end">
                            <app-money-display [amount]="row.paidAmount" />
                          </td>
                          <td class="text-end pe-3 text-danger fw-semibold">
                            <app-money-display [amount]="row.shortfallAmount" />
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </div>
        </div>

        <div class="col-lg-7">
          <div class="card border-0 shadow-sm h-100">
            <div
              class="card-header bg-white py-3 d-flex justify-content-between align-items-center">
              <h2 class="h6 fw-bold mb-0">Recent Double-Entry Ledger Postings</h2>
              <a routerLink="/ledger" class="btn btn-sm btn-outline-secondary">Full Journal</a>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 small">
                  <thead class="table-light">
                    <tr>
                      <th class="ps-3">#</th>
                      <th>Type</th>
                      <th>Description</th>
                      <th class="text-end pe-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (entry of d.recentEntries; track entry.id) {
                      <tr>
                        <td class="ps-3 text-muted fw-semibold">#{{ entry.entryNumber }}</td>
                        <td>
                          <span class="badge text-bg-light border">{{ entry.referenceType }}</span>
                        </td>
                        <td>
                          <div class="fw-medium">{{ entry.description }}</div>
                          <div class="text-muted">{{ entry.postedAt | date: 'mediumDate' }}</div>
                        </td>
                        <td class="text-end pe-3 fw-semibold">
                          <app-money-display [amount]="entry.lines[0]?.amount ?? '0.00'" />
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .kpi-icon {
      width: 34px;
      height: 34px;
      border-radius: 9px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
  `,
})
export class DashboardPage {
  protected readonly auth = inject(AuthService);
  private readonly api = inject(HazinaApiService);

  protected readonly selectedMonth = signal('2026-12');
  protected readonly loading = signal(false);
  protected readonly data = signal<DashboardOverview | null>(null);

  constructor() {
    effect(() => {
      const groupId = this.auth.activeGroupId();
      const month = this.selectedMonth();
      if (groupId) {
        void this.loadDashboard(groupId, month);
      }
    });
  }

  protected onChangeMonth(month: string): void {
    if (month) {
      this.selectedMonth.set(month);
    }
  }

  private async loadDashboard(groupId: string, month: string): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.api.getDashboard(groupId, month);
      this.data.set(res);
    } finally {
      this.loading.set(false);
    }
  }
}
