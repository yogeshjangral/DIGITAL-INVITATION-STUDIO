import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Account } from '../../core/invitations';
import { Studio, message, request } from '../../core/studio';
import { SunGateComponent } from '../../shared/ui/sun-gate';

@Component({
  selector:'app-account',
  imports:[FormsModule,RouterLink,SunGateComponent],
  templateUrl:'./account.html',
  styleUrl:'./account.css',
})
export default class AccountComponent {
  readonly mode = input.required<'register'|'login'|'recover'>();
  readonly checkout = input('');
  readonly version = input<string>();
  readonly extra = input<string>();
  readonly resume = input('');
  protected name = '';
  protected email = '';
  protected password = '';
  protected code = '';
  protected authenticator = '';
  protected readonly studio = inject(Studio);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly challenge = signal('');
  protected readonly visible = signal(false);
  protected readonly complete = signal(false);
  protected readonly seconds = signal(0);
  protected readonly copied = signal(false);
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    this.destroy.onDestroy(() => clearInterval(this.timer));
  }

  protected restart() {
    clearInterval(this.timer);
    this.challenge.set('');
    this.code = this.authenticator = this.password = '';
    this.visible.set(false);
    this.error.set('');
  }

  protected async copyCommand() {
    try {
      await navigator.clipboard.writeText('node server/local-code.mjs ' + this.challenge());
      this.copied.set(true);
    } catch {
      this.error.set('Select and copy the command manually.');
    }
  }

  protected async send() {
    if (this.busy()) return;
    this.error.set('');
    this.busy.set(true);
    try {
      const {challenge} = await request<{challenge:string}>('code',{email:this.email,purpose:this.mode()});
      if (this.destroy.destroyed) return;
      if (!/^[a-f0-9-]{36}$/.test(challenge)) throw Error('Unable to start verification.');
      this.challenge.set(challenge);
      this.copied.set(false);
      this.code = '';
      this.seconds.set(30);
      clearInterval(this.timer);
      this.timer = setInterval(() => {
        this.seconds.update(n=>n-1);
        if (!this.seconds()) clearInterval(this.timer);
      },1000);
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }

  protected async submit() {
    if (this.busy()) return;
    if (!this.challenge()) return this.send();
    this.error.set('');
    this.busy.set(true);
    try {
      await this.studio.ready;
      const fields = {name:this.name,email:this.email,password:this.password,
        code:this.code,challenge:this.challenge(),authenticator:this.authenticator};
      if (this.mode() === 'recover') {
        await request('recover',fields);
        this.restart();
        this.complete.set(true);
        return;
      }
      const user = await request<Account>(this.mode(), fields);
      this.restart();
      this.studio.expired.set(false);
      this.studio.user.set(user);
      if (this.destroy.destroyed) return;
      if (this.checkout()) {
        await this.router.navigate(['/checkout',this.checkout()],{
          queryParams:{version:this.version(),extra:this.extra()},replaceUrl:true
        });
        return;
      }
      const pending = this.studio.pending;
      const resumeDraft = pending && pending.template === this.resume();
      if (resumeDraft) {
        await request('events',{card:pending,published:false});
        this.studio.pending=undefined;
      }
      await this.router.navigate([user.admin && !resumeDraft ? '/admin' : '/dashboard']);
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
