import { environment } from '../../../environments/environment';

const API_OVERRIDE_KEY = 'hazina_web_api_url_v1';

/**
 * Resolves the active Hazina API URL.
 * Supports ?api=https://... query override or localStorage override so the GitHub Pages app can
 * switch between Render Cloud and a local tunnel without rebuilding.
 */
export function resolveHazinaApiUrl(): string {
  try {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const fromQuery = params.get('api')?.trim();
      if (fromQuery && /^https?:\/\//i.test(fromQuery)) {
        const cleaned = fromQuery.replace(/\/+$/, '');
        localStorage.setItem(API_OVERRIDE_KEY, cleaned);
        return cleaned;
      }
      const saved = localStorage.getItem(API_OVERRIDE_KEY)?.trim();
      if (saved && /^https?:\/\//i.test(saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore storage access restrictions
  }
  return environment.apiUrl;
}
