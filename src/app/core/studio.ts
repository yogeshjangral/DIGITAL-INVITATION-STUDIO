import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import type { Account, Invitation } from './invitations';

export class RequestError extends Error {
  constructor(readonly status:number, message:string) { super(message); }
}

export async function request<T>(path: string, data?: object): Promise<T> {
  const response = await fetch('/api/' + path, data ? {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data),
  } : {});
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The studio service is unavailable. Start the project with npm start.');
  }
  const result = await response.json();
  if (response.status === 401 && !['login','register','recover','code'].includes(path)) {
    window.dispatchEvent(new Event('studio-session-ended'));
  }
  if (!response.ok) throw new RequestError(response.status, result.error || 'Please try again.');
  return result;
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Please try again.';
}

@Injectable({ providedIn: 'root' })
export class Studio {
  readonly user = signal<Account | null>(null);
  readonly expired = signal(false);
  readonly ready = request<Account | null>('me').then(value => this.user.set(value)).catch(() => {});
  pending?: Invitation;

  constructor() {
    const ended = () => {
      this.user.set(null);
      this.expired.set(true);
    };
    window.addEventListener('studio-session-ended',ended);
    inject(DestroyRef).onDestroy(()=>window.removeEventListener('studio-session-ended',ended));
  }

  async signOut() {
    await request('logout', {});
    this.user.set(null);
    this.pending = undefined;
  }
}
