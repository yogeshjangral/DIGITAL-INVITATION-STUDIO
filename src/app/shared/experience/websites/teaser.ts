import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { Invitation } from '../../../core/invitations';
import { collectionFor, tierFor } from '../../../core/template-engine';
import { saveFile } from '../files';
import { paintVenue } from './venue';

@Component({
  selector:'app-teaser',
  template:`
    <button type="button" class="studio-link" (click)="download()" [disabled]="busy()">
      {{busy() ? 'Preparing teaser…' : 'Download six-second teaser'}}
    </button>
    <p class="text-sm">Silent preview with your name and date</p>
    <p role="alert">{{error()}}</p>
  `,
})
export class TeaserComponent {
  readonly card=input.required<Invitation>();
  protected readonly busy=signal(false);
  protected readonly error=signal('');
  private readonly stop=new AbortController();
  constructor(){ inject(DestroyRef).onDestroy(()=>this.stop.abort()); }

  protected async download() {
    const card=this.card();
    if(tierFor(card.template)!=='Premium' || this.busy())return;
    this.busy.set(true);
    this.error.set('');
    try {
      const {encode,capture}=await import('../record');
      const surface=document.createElement('canvas');
      surface.width=720; surface.height=960;
      const c=surface.getContext('2d')!;
      const {names,date}=card;
      const green=card.site?.palette==='lagoon';
      const font=card.site?.type==='sans-serif'?'sans-serif':'serif';
      const design=collectionFor(card.template);
      const frame=(t:number)=>{
        c.fillStyle=green?'#062c36':'#101c42';c.fillRect(0,0,720,960);
        c.save();c.translate(0,348);
        paintVenue(c,true,green,card.template);
        if (design) {
          c.translate(360,36);
          c.scale(Math.cos(t*Math.PI/4),1);
          c.rotate(t*Math.PI/16);
          for(let i=0;i<12;i++){
            c.rotate(Math.PI/6);
            c.fillStyle=i%2?'#f7bf66':'#fff1c8';
            c.beginPath();c.ellipse(0,-16,5,16,.2,0,Math.PI*2);c.fill();
          }
        } else {
          c.translate(260+32*t,362+6*Math.sin(t*2));
          c.rotate(.055*Math.sin(t*2));
          c.fillStyle='#ffbf66';
          c.fill(new Path2D('M-125 0H125L66 40H-70Z M0-210V-8H-94Z'));
          c.fillStyle='#fff3cd';
          c.fill(new Path2D('M5-166V-8H105Z M-125 0L66 40H-70Z'));
        }
        c.restore();
        c.textAlign='center';c.fillStyle='#ffda92';c.font='26px sans-serif';
        c.fillText(design?.kicker.toUpperCase()??'A BIRTHDAY BY THE LAKE',360,96,660);
        c.save();c.globalAlpha=Math.min(1,t*2);
        c.fillStyle='#fff3d4';c.font='94px '+font;
        c.fillText(names,360,223,650);
        c.font='40px serif';c.fillText(date,360,303);c.restore();
      };
      const signal=this.stop.signal;
      let file:Blob|undefined;
      if(typeof VideoEncoder!=='undefined')file=await encode(surface,frame,signal,undefined,2500000,6);
      file??=await capture(surface,frame,signal,undefined,6);
      if(!signal.aborted)saveFile(file,file.type.includes('webm')?'teaser.webm':'teaser.mp4');
    } catch {this.error.set('Unable to export. Try Chrome or Edge.');}
    finally {this.busy.set(false);}
  }
}
