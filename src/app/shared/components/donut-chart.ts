import { Component, computed, input } from '@angular/core';
import { MoneyDisplay } from './money-display';

export interface AllocationSliceInput {
  label: string;
  code: string;
  amount: string;
}

const PALETTE = ['#4338ca', '#d97706', '#7c3aed', '#0284c7'];

@Component({
  selector: 'app-donut-chart',
  imports: [MoneyDisplay],
  template: `
    <div class="d-flex flex-column align-items-center">
      <div class="position-relative donut-box mb-3">
        <svg
          viewBox="0 0 160 160"
          width="160"
          height="160"
          role="img"
          aria-label="Chama asset allocation donut chart">
          <circle cx="80" cy="80" r="58" fill="none" stroke="#e6e4dc" stroke-width="18" />
          @for (seg of segments(); track seg.code) {
            <circle
              cx="80"
              cy="80"
              r="58"
              fill="none"
              [attr.stroke]="seg.color"
              stroke-width="18"
              [attr.stroke-dasharray]="seg.dashArray"
              [attr.stroke-dashoffset]="seg.dashOffset"
              transform="rotate(-90 80 80)" />
          }
        </svg>
        <div class="donut-center text-center">
          <div class="text-muted extra-small">Total Assets</div>
          <div class="fw-bold small">
            <app-money-display [amount]="totalAssets()" />
          </div>
        </div>
      </div>

      <div class="w-100 d-flex flex-column gap-2">
        @for (seg of segments(); track seg.code) {
          <div class="d-flex justify-content-between align-items-center small">
            <span class="d-inline-flex align-items-center gap-2">
              <span class="slice-swatch" [style.background-color]="seg.color"></span>
              <span>{{ seg.label }}</span>
            </span>
            <span class="fw-semibold">
              <app-money-display [amount]="seg.amount" />
              <span class="text-muted ms-1">({{ seg.percent }}%)</span>
            </span>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    .donut-box {
      width: 160px;
      height: 160px;
    }

    .donut-center {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 0 22px;
    }

    .extra-small {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .slice-swatch {
      display: inline-block;
      width: 10px;
      height: 10px;
      border-radius: 3px;
    }
  `,
})
export class DonutChart {
  readonly items = input.required<AllocationSliceInput[]>();

  protected readonly totalAssets = computed(() =>
    this.items().reduce((acc, item) => acc + Math.max(0, Number(item.amount) || 0), 0)
  );

  protected readonly segments = computed(() => {
    const circumference = 2 * Math.PI * 58;
    const total = this.totalAssets();
    let cumulative = 0;

    return this.items().map((item, idx) => {
      const value = Math.max(0, Number(item.amount) || 0);
      const fraction = total > 0 ? value / total : 0;
      const arc = fraction * circumference;
      const offset = -cumulative;
      cumulative += arc;

      return {
        ...item,
        color: PALETTE[idx % PALETTE.length],
        percent: Math.round(fraction * 100),
        dashArray: `${arc} ${circumference - arc}`,
        dashOffset: offset,
      };
    });
  });
}
