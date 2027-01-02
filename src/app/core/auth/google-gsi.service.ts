import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      shape?: 'pill' | 'rectangular' | 'circle' | 'square';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      width?: number;
      logo_alignment?: 'left' | 'center';
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

/**
 * Wraps official Google Identity Services (GIS) so users get the real 1-tap Google Account Picker
 * on both localhost:4200 and https://edwinmambo.github.io without ever typing their email.
 */
@Injectable({ providedIn: 'root' })
export class GoogleGsiService {
  renderButton(
    container: HTMLElement,
    options: {
      text?: 'signin_with' | 'signup_with' | 'continue_with';
      onCredential: (idToken: string) => void;
      onUnavailable?: () => void;
    }
  ): void {
    const attempt = (retriesLeft: number) => {
      const gsi = window.google?.accounts?.id;
      if (gsi && environment.googleWebClientId) {
        container.innerHTML = '';
        gsi.initialize({
          client_id: environment.googleWebClientId,
          callback: response => {
            if (response.credential) {
              options.onCredential(response.credential);
            }
          },
        });
        gsi.renderButton(container, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: options.text ?? 'continue_with',
          width: Math.min(360, Math.max(260, container.clientWidth || 320)),
          logo_alignment: 'center',
        });
        return;
      }

      if (retriesLeft > 0) {
        setTimeout(() => attempt(retriesLeft - 1), 250);
      } else {
        options.onUnavailable?.();
      }
    };

    attempt(16);
  }
}
