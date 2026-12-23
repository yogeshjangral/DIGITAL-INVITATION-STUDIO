import {Component} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {HostedComponent} from './shared/experience/websites/hosted';
import {product} from './core/template-engine';
@Component({selector:'studio-demo',imports:[HostedComponent],template:'<app-hosted [card]="draft" context="demo" />'})
class Demo {readonly draft=product.draft}
document.title=product.name+' | Invitation website';
bootstrapApplication(Demo);
