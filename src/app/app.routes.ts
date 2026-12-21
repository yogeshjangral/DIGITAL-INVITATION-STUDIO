import { Route, Routes } from '@angular/router';
import { PublicLayoutComponent } from './layouts/public-layout/public-layout';

function page(path:string, title:string, loadComponent:NonNullable<Route['loadComponent']>, data:Route['data']={}): Route {
  return { path, title: title + ' | Digital Invitation Studio', loadComponent, data };
}

const preview = () => import('./features/invitation-preview/invitation-preview');
const editor = () => import('./features/editor/editor');
const protectDraft: Pick<Route,'canDeactivate'|'runGuardsAndResolvers'> = {
  canDeactivate:[(component:import('./features/editor/editor').default)=>component.canLeave()],
  runGuardsAndResolvers:'always',
};
const account = () => import('./features/authentication/account');
const dashboard = () => import('./features/dashboard/dashboard');
const info = () => import('./features/studio/info');

export const routes: Routes = [
  page('i/:id/:key','Guest invitation',()=>import('./features/invitation-preview/guest')),
  page('i/:id', 'You’re invited', () => import('./features/invitation-preview/guest')),
  {
    path: '', component: PublicLayoutComponent,
    children: [
      { path: '', pathMatch:'full', title:'Digital Invitation Studio', loadComponent:()=>import('./features/home/home') },
      page('templates','Explore Templates',()=>import('./features/templates/catalogue')),
      page('templates/:id','Template Details', preview, {title:'Template Details'}),
      { path:'how-it-works', redirectTo:'/#how-it-works', pathMatch:'full' },
      { path:'pricing', redirectTo:'/#pricing', pathMatch:'full' },
      page('about','About Us',info,{heading:'About Us'}),
      page('contact','Contact',info,{heading:'Contact'}),
      page('privacy','Privacy Policy',info,{heading:'Privacy Policy'}),
      page('terms','Terms and Conditions',info,{heading:'Terms and Conditions'}),
      page('guide','Studio guide',info,{heading:'Studio guide'}),
      { path:'social/:network', redirectTo:'/contact', pathMatch:'full' },
      page('checkout/:id','Simulated Checkout',()=>import('./features/checkout/checkout')),
      page('login','Login',account,{mode:'login'}),
      page('recover','Reset password',account,{mode:'recover'}),
      page('register','Register',account,{mode:'register'}),
      page('preview','Invitation Preview',preview,{title:'Invitation Preview',id:'marigold-veranda'}),
      page('preview/:id','Invitation Preview',preview,{title:'Invitation Preview'}),
    ],
  },
  {
    path:'', loadComponent:()=>import('./layouts/customer-layout/customer-layout'),
    children:[
      page('guests/:id','Guest list',()=>import('./features/dashboard/guests')),
      page('publish/:id','Publishing',()=>import('./features/dashboard/publishing')),
      page('dashboard','Customer Dashboard',dashboard,{admin:false}),
      {...page('editor','Invitation Editor',editor,{id:'marigold-veranda'}),...protectDraft},
      {...page('editor/:id','Invitation Editor',editor),...protectDraft},
    ],
  },
  {
    path:'admin', loadComponent:()=>import('./layouts/admin-layout/admin-layout'),
    children:[page('','Admin Dashboard',dashboard,{admin:true})],
  },
  {
    path:'**', component:PublicLayoutComponent,
    children:[page('', 'Page not found', ()=>import('./shared/components/placeholder-page'),
      { heading:'Page not found', message:'Check the address or return to the studio.' })],
  },
];
