import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {compile} from './products.mjs';
import {products,paintings} from '../src/app/core/product-release.mjs';
import {currentMaster,websiteDraft,listedWebsite} from '../src/app/core/template-engine.ts';

test('each release supplies the matching renderer, listing and independent order draft',()=>{
  assert.ok(products.length);
  for(const p of products){
    assert.equal(typeof paintings.get(p.id),'function');
    assert.equal(listedWebsite(p.id),p.listed);
    const master=currentMaster(p.id);
    assert.equal(master.tier,p.tier);
    const order=websiteDraft(master);
    assert.deepEqual(order,p.draft);
    order.site.gallery.push('customer only');
    assert.equal(websiteDraft(master).site.gallery.length,0);
  }
});

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'studio-catalogue-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  writeFileSync(join(root,'package.json'),JSON.stringify({name:'@studio/invitation-websites',private:true,version:'1.0.0'}));
  const include=(...ids)=>writeFileSync(join(root,'included.json'),JSON.stringify(ids));
  include('one');
  return {root,include,add(id,listed=true,color='red',name='Sample'){
    const folder=join(root,'products',id);
    mkdirSync(folder,{recursive:true});
    const {draft,tier,collection,alt}=structuredClone(products[0]);
    draft.template=id;
    writeFileSync(join(folder,'storefront.json'),JSON.stringify({listed,position:1,style:'Garden',color,alt}));
    writeFileSync(join(folder,'product.js'),'window.invitationProduct = '+JSON.stringify({draft,tier,name,collection})+';');
    writeFileSync(join(folder,'artwork.js'),'(() => {\nconst paint = c=>c.fillStyle="'+color+'";\nwindow.paintInvitation = paint;\n})();');
  }};
}

test('only explicitly included designs enter the release and retired artwork stays available',async t=>{
  const {root,add,include}=fixture(t);
  add('one');
  const first=compile(root);
  add('two');
  assert.equal(compile(root,first),first);
  include('one','two');
  add('one',false,'red','Updated name');
  const second=compile(root,first);
  assert.equal(compile(root,second),second);
  const result=await import('data:text/javascript;base64,'+Buffer.from(second).toString('base64'));
  assert.deepEqual(result.products.filter(p=>p.listed).map(p=>p.id),['two']);
  assert.equal(result.products[0].name,'Updated name');
  const context={};
  result.paintings.get('one')(context,false);
  assert.equal(context.fillStyle,'red');
});

test('reject deletion, overwriting pinned artwork and private media',t=>{
  const {root,add}=fixture(t);
  add('one');
  const first=compile(root);
  add('one',true,'blue');
  assert.throws(()=>compile(root,first),/Protected design/);
  const other=fixture(t);
  other.add('two');
  other.include('two');
  assert.throws(()=>compile(other.root,first),/Missing one/);
  const {draft,tier,collection}=structuredClone(products[0]);
  draft.template='one';
  draft.site.gallery.push('private');
  writeFileSync(join(root,'products/one/product.js'),'window.invitationProduct = '+JSON.stringify({name:'Sample',draft,tier,collection})+';');
  assert.throws(()=>compile(root),/private media/);
});
