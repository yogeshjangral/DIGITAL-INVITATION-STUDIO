import {ChangeDetectionStrategy,Component,ElementRef,inject,signal,viewChild} from '@angular/core';
import {RouterLink,RouterLinkActive} from '@angular/router';
import {Studio} from '../../../core/studio';
import {occasions} from '../../../core/invitations';
import {SunGateComponent} from '../../ui/sun-gate';

@Component({
  selector:'app-site-header',
  imports:[RouterLink,RouterLinkActive,SunGateComponent],
  templateUrl:'./site-header.html',
  styleUrl:'./site-header.css',
  changeDetection:ChangeDetectionStrategy.OnPush,
  host:{'(document:click)':'outside($event)'}
})
export class SiteHeaderComponent {
  protected readonly studio=inject(Studio);
  protected readonly occasions=occasions;
  protected readonly menu=signal(false);
  protected readonly explore=signal(false);
  private readonly host=inject(ElementRef<HTMLElement>);
  private readonly toggle=viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
  private readonly disclosure=viewChild.required<ElementRef<HTMLButtonElement>>('disclosure');

  protected outside(event:Event) {
    const target=event instanceof FocusEvent ? event.relatedTarget : event.target;
    if(target instanceof Node && !this.host.nativeElement.contains(target)) this.close();
  }
  protected close() {
    this.menu.set(false);
    this.explore.set(false);
  }
  protected escape() {
    if(this.explore()) {
      this.explore.set(false);
      this.disclosure().nativeElement.focus();
    } else if(this.menu()) {
      this.close();
      this.toggle().nativeElement.focus();
    }
  }
}
