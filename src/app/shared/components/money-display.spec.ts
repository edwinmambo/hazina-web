import { TestBed } from '@angular/core/testing';
import { PrivacyService } from '../../core/services/privacy-service';
import { MoneyDisplay } from './money-display';

describe('MoneyDisplay & Privacy Blur', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MoneyDisplay],
    }).compileComponents();
  });

  it('formats KES balances cleanly and applies optical Gaussian blur when PrivacyService blur is toggled', async () => {
    const fixture = TestBed.createComponent(MoneyDisplay);
    fixture.componentRef.setInput('amount', '125400.50');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('KES 125,400.50');
    expect(host.querySelector('.hazina-money-blurred')).toBeNull();

    const privacy = TestBed.inject(PrivacyService);
    privacy.toggle();
    await fixture.whenStable();

    expect(privacy.isBlurred()).toBe(true);
    expect(host.querySelector('.hazina-money-blurred')).not.toBeNull();
    expect(host.textContent).toContain('KES 125,400.50');
  });
});
