import { TestBed } from '@angular/core/testing';
import { TrendChart } from './trend-chart';

describe('TrendChart', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrendChart],
    }).compileComponents();
  });

  it('renders SVG grouped bars for 6-month cashflow trends', async () => {
    const fixture = TestBed.createComponent(TrendChart);
    fixture.componentRef.setInput('series', [
      {
        periodMonth: '2026-10',
        contributions: '48000.00',
        disbursements: '0.00',
        repayments: '0.00',
        expenses: '0.00',
      },
      {
        periodMonth: '2026-11',
        contributions: '48000.00',
        disbursements: '45000.00',
        repayments: '0.00',
        expenses: '0.00',
      },
      {
        periodMonth: '2026-12',
        contributions: '36000.00',
        disbursements: '0.00',
        repayments: '16500.00',
        expenses: '1800.00',
      },
    ]);
    await fixture.whenStable();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.querySelectorAll('rect').length).toBe(9);
  });
});
