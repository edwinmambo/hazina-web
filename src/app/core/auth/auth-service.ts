import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { resolveHazinaApiUrl } from '../config/api-url.util';
import type {
  AuthMembership,
  AuthSessionResponse,
  GroupRole,
  UserProfile,
} from '../../shared/models/api.models';

const SESSION_KEY = 'hazina_session_v1';
const ACTIVE_GROUP_KEY = 'hazina_active_group_v1';

interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
  memberships: AuthMembership[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _user = signal<UserProfile | null>(null);
  private readonly _accessToken = signal<string | null>(null);
  private readonly _refreshToken = signal<string | null>(null);
  private readonly _memberships = signal<AuthMembership[]>([]);
  private readonly _activeGroupId = signal<string | null>(null);

  readonly user = this._user.asReadonly();
  readonly accessToken = this._accessToken.asReadonly();
  readonly memberships = this._memberships.asReadonly();
  readonly activeGroupId = this._activeGroupId.asReadonly();

  readonly isAuthenticated = computed(() => Boolean(this._accessToken() && this._user()));

  readonly activeMembership = computed<AuthMembership | null>(() => {
    const list = this._memberships();
    const id = this._activeGroupId();
    return list.find(m => m.groupId === id) ?? list[0] ?? null;
  });

  readonly activeRole = computed<GroupRole | null>(() => this.activeMembership()?.role ?? null);

  readonly activeDisplayRole = computed<string>(() => {
    const m = this.activeMembership();
    if (!m) return 'MEMBER';
    const parts: string[] = [
      m.customRoleName ? m.customRoleName : m.isAssistant ? `Assistant ${m.role}` : m.role,
    ];
    for (const extra of m.extraRoles ?? []) {
      if (extra !== m.role && !parts.includes(extra)) parts.push(extra);
    }
    return parts.join(' + ');
  });

  readonly enableLoans = computed<boolean>(() => this.activeMembership()?.enableLoans ?? true);

  // Multi-role & custom-role-aware segregated role helpers
  readonly isChair = computed(() => {
    const m = this.activeMembership();
    if (!m) return false;
    const perms = m.customPermissions ?? [];
    return (
      m.role === 'CHAIR' ||
      (m.extraRoles ?? []).includes('CHAIR') ||
      perms.includes('MANAGE_CHAMA') ||
      perms.includes('MANAGE_MEMBERS')
    );
  });
  readonly isTreasurer = computed(() => {
    const m = this.activeMembership();
    if (!m) return false;
    return (
      m.role === 'TREASURER' ||
      (m.extraRoles ?? []).includes('TREASURER') ||
      (m.customPermissions ?? []).includes('MANAGE_FINANCES')
    );
  });
  readonly isSecretary = computed(() => {
    const m = this.activeMembership();
    if (!m) return false;
    return (
      m.role === 'SECRETARY' ||
      (m.extraRoles ?? []).includes('SECRETARY') ||
      (m.customPermissions ?? []).includes('RECORD_MEETINGS')
    );
  });

  readonly canInviteMembers = computed(() => this.isChair() || this.isSecretary());

  constructor() {
    this.hydrateFromStorage();
  }

  async login(identifier: string, password: string): Promise<AuthSessionResponse> {
    const res = await firstValueFrom(
      this.http.post<AuthSessionResponse>(`${resolveHazinaApiUrl()}/auth/login`, {
        identifier,
        password,
      })
    );
    this.applySession(res);
    return res;
  }

  async register(payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    inviteCode?: string;
  }): Promise<AuthSessionResponse> {
    const res = await firstValueFrom(
      this.http.post<AuthSessionResponse>(`${resolveHazinaApiUrl()}/auth/register`, payload)
    );
    this.applySession(res);
    return res;
  }

  async signInWithGoogle(payload: {
    idToken?: string;
    email?: string;
    fullName?: string;
    phone?: string;
    inviteCode?: string;
  }): Promise<AuthSessionResponse> {
    const res = await firstValueFrom(
      this.http.post<AuthSessionResponse>(`${resolveHazinaApiUrl()}/auth/google`, payload)
    );
    this.applySession(res);
    return res;
  }

  async refreshProfile(): Promise<void> {
    if (!this._accessToken()) return;
    const res = await firstValueFrom(
      this.http.get<{ user: UserProfile; memberships: AuthMembership[] }>(
        `${resolveHazinaApiUrl()}/auth/me`
      )
    );
    this._user.set(res.user);
    this._memberships.set(res.memberships);
    if (!res.memberships.some(m => m.groupId === this._activeGroupId())) {
      this.selectGroup(res.memberships[0]?.groupId ?? null);
    }
    this.persistSession();
  }

  selectGroup(groupId: string | null): void {
    this._activeGroupId.set(groupId);
    try {
      if (groupId) {
        localStorage.setItem(ACTIVE_GROUP_KEY, groupId);
      } else {
        localStorage.removeItem(ACTIVE_GROUP_KEY);
      }
    } catch {
      // Ignore storage error
    }
  }

  logout(): void {
    const refresh = this._refreshToken();
    if (refresh) {
      this.http
        .post(`${resolveHazinaApiUrl()}/auth/logout`, { refreshToken: refresh })
        .subscribe({ error: () => undefined });
    }
    this._user.set(null);
    this._accessToken.set(null);
    this._refreshToken.set(null);
    this._memberships.set([]);
    this._activeGroupId.set(null);
    try {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(ACTIVE_GROUP_KEY);
    } catch {
      // Ignore storage error
    }
    void this.router.navigate(['/auth/login']);
  }

  private applySession(res: AuthSessionResponse): void {
    this._accessToken.set(res.accessToken);
    this._refreshToken.set(res.refreshToken);
    this._user.set(res.user);
    this._memberships.set(res.memberships);

    const currentGroup = this._activeGroupId();
    const validGroup = res.memberships.find(m => m.groupId === currentGroup)?.groupId;
    this.selectGroup(validGroup ?? res.memberships[0]?.groupId ?? null);
    this.persistSession();
  }

  private persistSession(): void {
    const accessToken = this._accessToken();
    const refreshToken = this._refreshToken();
    const user = this._user();
    if (!accessToken || !refreshToken || !user) return;

    const data: StoredSession = {
      accessToken,
      refreshToken,
      user,
      memberships: this._memberships(),
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage error
    }
  }

  private hydrateFromStorage(): void {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredSession;
      this._accessToken.set(parsed.accessToken);
      this._refreshToken.set(parsed.refreshToken);
      this._user.set(parsed.user);
      this._memberships.set(parsed.memberships ?? []);
      const savedGroup = localStorage.getItem(ACTIVE_GROUP_KEY);
      const validGroup = parsed.memberships?.find(m => m.groupId === savedGroup)?.groupId;
      this._activeGroupId.set(validGroup ?? parsed.memberships?.[0]?.groupId ?? null);
    } catch {
      // Ignore corrupted local storage
    }
  }
}
