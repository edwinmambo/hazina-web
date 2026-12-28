# Hazina Web Dashboard (`hazina-web`)

Modern **Angular 22** (`Signals` + `Zoneless` + Standalone) administrative and member portal for **Hazina** Chamas & SACCOs, styled with **Bootstrap 5 SCSS + Bootstrap Icons**.

## Features

- **1-Click Privacy Blur:** Persistent Signal-driven balance masking (`KES •••,•••.••`) across KPI cards, tables, charts, and statements for safe viewing in public venues.
- **Executive Overview & Charts:** Liquid Cash & M-Pesa Pool, Monthly Collection Rate progress, Active Loans KPI, interactive **6-Month Cashflow SVG Bar Chart**, and **Asset Allocation Donut Chart**.
- **Multi-Chama Switcher & Role-Aware UI:** Switch seamlessly across groups and adapt controls dynamically to `CHAIR`, `TREASURER`, `SECRETARY`, or `MEMBER` permissions.
- **Contributions & M-Pesa Reconciliation:** Trigger Daraja STK pushes, simulate/verify webhook callbacks, filter monthly arrears, and post manual collections.
- **Loans & Waterfall Schedules:** Review `PENDING` applications, disburse from pool liquidity, inspect installment schedules, record repayments, and assess late fines.
- **Double-Entry Journal & Audit Exports:** Inspect balanced `DEBIT`/`CREDIT` lines, post operating expenses, execute audited reversals, and export **CSV** or **Print/Save-as-PDF** statements.

## Commands

```bash
yarn install
yarn start         # http://localhost:4200 (connects to http://localhost:3000/api/v1)
yarn lint          # Angular ESLint + template accessibility rules
yarn lint:styles   # Stylelint SCSS check
yarn format        # Prettier check
yarn test:ci       # Vitest zoneless component & service tests
yarn build         # Production bundle
```
