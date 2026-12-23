import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const cards=[];
for(const folder of readdirSync('products',{withFileTypes:true})){
 if(!folder.isDirectory())continue;
 const id=folder.name;
 if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw Error('Use a lowercase folder name with hyphens: '+id);
 const path='products/'+id+'/';
 for(const file of ['index.html','artwork.js','renderer.js','THIRD-PARTY-NOTICES.txt'])readFileSync(path+file);
 const info=JSON.parse(readFileSync(path+'product.js','utf8').trim().replace(/^window[.]invitationProduct *= */,'').replace(/;$/,''));
 if(info.draft.template!==id || !['Standard','Premium'].includes(info.tier)) throw Error('Check tier and draft.template in '+id);
 cards.push('<a href="'+path+'index.html"><small>'+info.tier+' · '+escape(info.draft.occasion)+'</small>'+escape(info.name)+' ↗</a>');
}
writeFileSync('index.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invitation websites</title><style>body{margin:6vh auto;padding:0 5vw;max-width:960px;background:#fbf5eb;color:#50172a;font:18px/1.6 system-ui}h1{font:normal clamp(2.2rem,6vw,4rem) Georgia;margin-bottom:0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:1rem;margin-top:2rem}a{padding:1.2rem;border:1px solid #d4b999;border-radius:12px;background:#fffaf3;color:inherit;text-decoration:none;font:1.55rem Georgia}a:hover,a:focus{outline:2px solid currentColor}small{display:block;font:14px system-ui;margin-bottom:.6rem;color:#795031}</style><h1>Invitation websites</h1><p>'+cards.length+' private offline previews · No replies are sent</p><main>'+cards.join('')+'</main></html>');
console.log(cards.length+' products');
