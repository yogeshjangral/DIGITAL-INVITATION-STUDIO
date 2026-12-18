import { collectionFor } from '../../../core/template-engine';
import { Component, ElementRef, input, viewChild, afterRenderEffect, signal } from '@angular/core';
import { paintVenue } from './venue';

@Component({
  selector:'app-venue',
  template:`
    <canvas #art width="3" height="2" role="img" [attr.aria-label]="collection()?.alt ?? (premium() ?
      'A paper sailboat on moonlit water beside a pavilion' : 'A marigold arch framing a garden pavilion')"></canvas>
    @if (premium() && collection()) {
      <div class="pendant" [class.spin]="motion() && opened()" aria-hidden="true">
        <span>@for (a of petals; track a) { <b [style.transform]="'rotate('+a+'deg) rotateY(35deg)'"></b> }</span>
      </div>
    } @else if (premium()) {
      <div class="water" [class.still]="!motion()" [class.sailing]="opened()" aria-hidden="true">
        <div class="boat">
          <i class="left"></i><i class="right"></i><i class="hull"></i><i class="bow"></i><i class="flag"></i>
        </div>
      </div>
    }
  `,
  styles:`
    :host {display:block; position:relative; overflow:hidden}
    canvas {display:block; width:100%; height:auto}
    .pendant {position:absolute;top:0;left:45%;width:10%;aspect-ratio:1;perspective:240px}
    .pendant span {position:absolute;inset:0;transform-style:preserve-3d}
    .pendant b {position:absolute;bottom:50%;left:40%;height:46%;width:20%;border-radius:100% 0;
      transform-origin:center bottom;background:linear-gradient(40deg,#ef8b29,#fff6cc)}
    @media(prefers-reduced-motion:no-preference) {
      .spin span {animation:turn 8s linear infinite}
      @keyframes turn {to{transform:rotateY(360deg) rotateZ(90deg)}}
    }
    .water {position:absolute; inset:0; perspective:600px; pointer-events:none}
    .boat {position:absolute; bottom:16%; left:33%; width:34%; height:46%; transform-style:preserve-3d; transform:rotateY(-16deg)}
    i {position:absolute; display:block; transform-origin:bottom; backface-visibility:visible}
    .left {inset:0 50% 22% 10%; background:linear-gradient(75deg,#ffbe65,#fff5cc);
      clip-path:polygon(100% 0,100% 100%,0 100%); transform:rotateY(-23deg); transform-origin:right}
    .right {inset:16% 8% 22% 52%;background:linear-gradient(105deg,#fffdf0,#cadff7);
      clip-path:polygon(0 0,100% 100%,0 100%);transform:rotateY(24deg);transform-origin:left}
    .hull {inset:80% 0 0; background:#eda354; clip-path:polygon(0 0,100% 0,73% 100%,23% 100%);transform:rotateX(-25deg)}
    .bow {inset:80% 0 0; background:#fff4ca;clip-path:polygon(0 0,73% 100%,23% 100%);transform:rotateX(-25deg)}
    .flag {top:0;left:50%;width:20%;height:12%;background:#fb886d;clip-path:polygon(0 0,100% 50%,0 100%)}
    @media(prefers-reduced-motion:no-preference) {
      .sailing:not(.still) .boat {animation:launch 2s ease-out,drift 8s ease-in-out 2s infinite alternate}
      .sailing:not(.still) .left {animation:unfold 1.6s ease-out}
      .sailing:not(.still) .right {animation:starboard 1.8s ease-out}
      @keyframes unfold {from{transform:rotateY(158deg)}}
      @keyframes starboard {from{transform:rotateY(-158deg)}}
      @keyframes launch {from{transform:translateY(18%) rotateY(-145deg) scale(.6)}}
      @keyframes drift {to{transform:translate(19%,3%) rotateZ(4deg) rotateY(22deg)}}
    }
  `
})
export class VenueComponent {
  readonly thumbnail=input(false);
  private readonly nearby=signal(false);
  readonly design=input('');
  protected readonly petals=Array.from({length:12},(_,i)=>i*30);
  protected collection(){return collectionFor(this.design());}
  readonly premium=input(false);
  readonly green=input(false);
  readonly motion=input(false);
  readonly opened=input(false);
  private readonly art=viewChild.required<ElementRef<HTMLCanvasElement>>('art');
  constructor(){
    afterRenderEffect(onCleanup=>{
      const premium=this.premium(), green=this.green();
      const canvas=this.art().nativeElement;
      if(typeof CanvasRenderingContext2D==='undefined') return;
      if(this.thumbnail() && !this.nearby() && typeof IntersectionObserver!=='undefined'){
        const observer=new IntersectionObserver(entries=>{
          if(entries.some(entry=>entry.isIntersecting)) this.nearby.set(true);
        },{rootMargin:'400px 0px'});
        observer.observe(canvas);
        onCleanup(()=>observer.disconnect());
        return;
      }
      const scale=this.thumbnail()?1:1.5;
      canvas.width=720*scale;
      canvas.height=480*scale;
      const c=canvas.getContext('2d');
      if(!c)return;
      c.setTransform(scale,0,0,scale,0,0);
      paintVenue(c,premium,green,this.design());
    });
  }
}
