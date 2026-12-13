import { Injectable, signal } from '@angular/core';
import type { Account, Invitation } from './invitations';

export async function request<T>(path: string, data?: object): Promise<T> {
  const response = await fetch('/api/' + path, data ? {
    method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(data),
  } : {});
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The studio service is unavailable. Start the project with npm start.');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Please try again.');
  return result;
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Please try again.';
}

@Injectable({ providedIn: 'root' })
export class Studio {
  readonly user = signal<Account | null>(null);
  readonly ready = request<Account | null>('me').then(value => this.user.set(value)).catch(() => {});
  pending?: Invitation;

  async signOut() {
    await request('logout', {});
    this.user.set(null);
    this.pending = undefined;
  }
}
