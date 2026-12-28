import { Component, computed, inject, input } from '@angular/core';
import { PrivacyService } from '../../core/services/privacy-service';

export interface MonthlyTrendPoint {
  periodMonth: string;
  contributions: string;
  disbursements: string;
  repayments: string;
  expenses: string;
}

@Component({
  selector: 'app-trend-chart',
  template: `
    <div class="trend-chart-wrap">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div class="d-flex flex-wrap gap-3 small">
          <span class="d-inline-flex align-items-center gap-1">
            <span class="legend-dot bg-indigo"></span> Contributions
          </span>
          <span class="d-inline-flex align-items-center gap-1">
            <span class="legend-dot bg-plum"></span> Loan Repayments
          </span>
          <span class="d-inline-flex align-items-center gap-1">
            <span class="legend-dot bg-amber"></span> Payouts &amp; Disbursements
          </span>
        </div>
        <span class="text-muted small">6-Month Cashflow (KES)</span>
      </div>

      <svg
        viewBox="0 0 640 230"
        class="w-100 trend-svg"
        role="img"
        aria-label="Six month Chama contributions, loan repayments, and disbursements chart">
        @for (tick of yTicks(); track tick.y) {
          <line
            x1="56"
            [attr.y1]="tick.y"
            x2="624"
            [attr.y2]="tick.y"
            stroke="#e2e8f0"
            stroke-dasharray="3 3" />
          <text x="48" [attr.y]="tick.y + 4" text-anchor="end" class="axis-label">
            {{ isBlurred() ? '•••' : tick.label }}
          </text>
        }

        @for (bar of bars(); track bar.month) {
          <g>
            <rect
              [attr.x]="bar.xContrib"
              [attr.y]="bar.yContrib"
              width="16"
              [attr.height]="bar.hContrib"
              rx="4"
              fill="#4338ca">
              <title>{{ bar.month }} Contributions: KES {{ bar.contribRaw }}</title>
            </rect>
            <rect
              [attr.x]="bar.xRepay"
              [attr.y]="bar.yRepay"
              width="16"
              [attr.height]="bar.hRepay"
              rx="4"
              fill="#7c3aed">
              <title>{{ bar.month }} Repayments: KES {{ bar.repayRaw }}</title>
            </rect>
            <rect
              [attr.x]="bar.xDisburse"
              [attr.y]="bar.yDisburse"
              width="16"
              [attr.height]="bar.hDisburse"
              rx="4"
              fill="#d97706">
              <title>{{ bar.month }} Disbursements: KES {{ bar.disburseRaw }}</title>
            </rect>
            <text
              [attr.x]="bar.centerX"
              y="216"
              text-anchor="middle"
              class="axis-label fw-semibold">
              {{ bar.shortLabel }}
            </text>
          </g>
        }
      </svg>
    </div>
  `,
  styles: `
    .trend-svg {
      height: auto;
      max-height: 240px;
      overflow: visible;
    }

    .axis-label {
      fill: #64748b;
      font-size: 11px;
      font-family: inherit;
    }

    .legend-dot {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }

    .bg-indigo {
      background-color: #4338ca;
    }

    .bg-plum {
      background-color: #7c3aed;
    }

    .bg-amber {
      background-color: #d97706;
    }
  `,
})
export class TrendChart {
  private readonly privacy = inject(PrivacyService);

  readonly series = input.required<MonthlyTrendPoint[]>();
  protected readonly isBlurred = this.privacy.isBlurred;

  private readonly maxVal = computed(() => {
    let max = 10000;
    for (const pt of this.series()) {
      max = Math.max(
        max,
        Number(pt.contributions) || 0,
        Number(pt.repayments) || 0,
        Number(pt.disbursements) || 0
      );
    }
    return Math.ceil(max / 10000) * 10000;
  });

  protected readonly yTicks = computed(() => {
    const top = this.maxVal();
    const chartTop = 18;
    const chartBottom = 192;
    const steps = 4;
    const list = [];
    for (let i = 0; i <= steps; i++) {
      const ratio = i / steps;
      const val = Math.round(top * (1 - ratio));
      const y = chartTop + (chartBottom - chartTop) * ratio;
      const label = val >= 1000 ? `${Math.round(val / 1000)}k` : String(val);
      list.push({ y, label });
    }
    return list;
  });

  protected readonly bars = computed(() => {
    const pts = this.series();
    const top = this.maxVal();
    const chartTop = 18;
    const chartBottom = 192;
    const plotHeight = chartBottom - chartTop;
    const slotWidth = pts.length > 0 ? 560 / pts.length : 90;

    return pts.map((pt, idx) => {
      const centerX = 64 + slotWidth * idx + slotWidth / 2;
      const cVal = Number(pt.contributions) || 0;
      const rVal = Number(pt.repayments) || 0;
      const dVal = Number(pt.disbursements) || 0;

      const hContrib = Math.max(cVal > 0 ? 4 : 1, (cVal / top) * plotHeight);
      const hRepay = Math.max(rVal > 0 ? 4 : 1, (rVal / top) * plotHeight);
      const hDisburse = Math.max(dVal > 0 ? 4 : 1, (dVal / top) * plotHeight);

      const [yr, mo] = pt.periodMonth.split('-');
      const monthNames = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      const shortLabel = `${monthNames[(Number(mo) || 1) - 1]} '${yr.slice(2)}`;

      return {
        month: pt.periodMonth,
        shortLabel,
        centerX,
        xContrib: centerX - 27,
        yContrib: chartBottom - hContrib,
        hContrib,
        contribRaw: cVal.toLocaleString('en-KE'),
        xRepay: centerX - 8,
        yRepay: chartBottom - hRepay,
        hRepay,
        repayRaw: rVal.toLocaleString('en-KE'),
        xDisburse: centerX + 11,
        yDisburse: chartBottom - hDisburse,
        hDisburse,
        disburseRaw: dVal.toLocaleString('en-KE'),
      };
    });
  });
}
