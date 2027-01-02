import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { ShellLayout } from './shared/components/shell-layout';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./features/auth/auth.routes').then(m => m.AUTH_ROUTES),
  },
  {
    path: 'join/:code',
    loadComponent: () => import('./features/join/join-invite-page').then(m => m.JoinInvitePage),
  },
  {
    path: '',
    component: ShellLayout,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-page').then(m => m.DashboardPage),
      },
      {
        path: 'setup',
        loadComponent: () => import('./features/setup/setup-page').then(m => m.SetupPage),
      },
      {
        path: 'members',
        loadComponent: () => import('./features/members/members-page').then(m => m.MembersPage),
      },
      {
        path: 'contributions',
        loadComponent: () =>
          import('./features/contributions/contributions-page').then(m => m.ContributionsPage),
      },
      {
        path: 'loans',
        loadComponent: () => import('./features/loans/loans-page').then(m => m.LoansPage),
      },
      {
        path: 'ledger',
        loadComponent: () => import('./features/ledger/ledger-page').then(m => m.LedgerPage),
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/reports/reports-page').then(m => m.ReportsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
