import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector:'app-palace',
  templateUrl:'./palace.html',
  styles:':host{display:block;pointer-events:none} svg{width:100%;height:auto}',
  changeDetection:ChangeDetectionStrategy.OnPush
})
export class PalaceComponent {
  readonly stars=Array.from({length:62},(_,i)=>
    `translate(${38+i*113%695} ${20+i*i*37%285}) scale(${(i%5+2)/7})`);
  readonly arches=Array.from({length:13},(_,i)=>(i-6)*47);
  readonly reflections=Array.from({length:108},(_,i)=>({
    stroke:i%3?'#f5b675':'#ab4c54',opacity:.25+i%5*.12,
    d:`M${i*83%690} ${441+i*i*11%107}h${7+i*41%65}`
  }));
}
