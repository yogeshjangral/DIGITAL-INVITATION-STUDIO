import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Account } from '../../core/invitations';
import { Studio, message, request } from '../../core/studio';
import { PrimaryButtonComponent } from '../../shared/ui/buttons';

@Component({
  selector:'app-account',
  imports:[FormsModule,RouterLink,PrimaryButtonComponent],
  template:`
    <section class="studio-page narrow">
      <div class="studio-form panel">
        <p class="eyebrow">My studio</p>
        <h1>{{ mode() === 'register' ? 'Register' : 'Login' }}</h1>
        @if (studio.user()) {
          <p>Signed in as {{ studio.user()?.name }}.</p>
          <a appPrimaryButton routerLink="/dashboard">My invitations</a>
        } @else {
          <p>{{ mode()==='register' ? 'Create an account to save designs and manage guest replies.' : 'Welcome back. Pick up where you left off.' }}</p>
          <form (ngSubmit)="submit()" ngNativeValidate>
            @if (mode()==='register') {
              <label>Your name<input type="text" autocomplete="name" required name="name" maxlength="100" [(ngModel)]="name"></label>
            }
            <label>Email<input type="email" required name="email" autocomplete="email" [(ngModel)]="email"></label>
            <label>Password<input type="password" required minlength="8" maxlength="128" name="password"
              [autocomplete]="mode()==='register' ? 'new-password' : 'current-password'" [(ngModel)]="password"></label>
            <p class="text-sm">At least 8 characters.</p>
            <p role="alert">{{ error() }}</p>
            <button appPrimaryButton [disabled]="busy()">{{ mode()==='register' ? 'Create account' : 'Login' }}</button>
          </form>
          <a class="studio-link" [routerLink]="mode()==='register'?'/login':'/register'" queryParamsHandling="preserve">
            {{ mode()==='register' ? 'Already registered? Log in' : 'Create an account' }}
          </a>
        }
      </div>
    </section>
  `,
})
export default class AccountComponent {
  readonly mode = input.required<string>();
  readonly resume = input('');
  protected name = '';
  protected email = '';
  protected password = '';
  protected readonly studio = inject(Studio);
  private readonly router = inject(Router);
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected async submit() {
    this.busy.set(true);
    try {
      await this.studio.ready;
      const user = await request<Account>(this.mode(), {name:this.name,email:this.email,password:this.password});
      this.studio.user.set(user);
      const pending = this.studio.pending;
      if (pending && pending.template === this.resume()) {
        await request('events',{card:pending,published:false});
        this.studio.pending=undefined;
      }
      await this.router.navigate(['/dashboard']);
    } catch (err) { this.error.set(message(err)); }
    finally { this.busy.set(false); }
  }
}
