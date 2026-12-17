import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector:'app-sun-gate',
  changeDetection:ChangeDetectionStrategy.OnPush,
  host:{'aria-hidden':'true'},
  styles:':host {display:inline-block;width:44px;flex:none} svg{width:100%;height:auto}',
  template:`<svg viewBox="0 0 64 70" fill="none" stroke="currentColor" stroke-width="2">
  <path d="M6 61V34Q0 25 12 23Q8 14 21 15Q20 9 32 3Q44 9 43 15Q56 14 52 23Q64 25 58 34V61ZM2 66H62M12 61V37Q11 28 20 28Q19 20 32 15Q45 20 44 28Q53 28 52 37V61"/>
  <circle cx="32" cy="41" r="8"/><path d="M32 25V30M32 52V57M16 41H21M43 41H48M21 30L25 34M39 48L43 52M21 52L25 48M39 34L43 30"/>
 </svg>`
})
export class SunGateComponent {}
