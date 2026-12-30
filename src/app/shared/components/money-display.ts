import { Component, computed, inject, input } from '@angular/core';
import { PrivacyService } from '../../core/services/privacy-service';

@Component({
  selector: 'app-money-display',
  template: `
    <span
      class="hazina-money"
      [class.hazina-money-blurred]="shouldBlur()"
      [attr.aria-label]="shouldBlur() ? 'Balance blurred by privacy mode' : formatted()">
      <span [attr.aria-hidden]="shouldBlur() ? 'true' : null">{{ formatted() }}</span>
    </span>
  `,
  styles: `
    .hazina-money {
      display: inline-block;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.01em;
      transition:
        filter 0.18s ease,
        opacity 0.18s ease;
    }

    .hazina-money-blurred {
      filter: blur(6.5px);
      user-select: none;
      opacity: 0.88;
    }
  `,
})
export class MoneyDisplay {
  private readonly privacy = inject(PrivacyService);

  readonly amount = input.required<string | number>();
  readonly currency = input<string>('KES');
  readonly forceVisible = input<boolean>(false);

  protected readonly shouldBlur = computed(() => this.privacy.isBlurred() && !this.forceVisible());

  protected readonly formatted = computed(() => {
    const raw = this.amount();
    const numeric = typeof raw === 'number' ? raw : Number(raw);
    const safe = Number.isFinite(numeric) ? numeric : 0;
    const formattedNumber = new Intl.NumberFormat('en-KE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
    return `${this.currency()} ${formattedNumber}`;
  });
}
