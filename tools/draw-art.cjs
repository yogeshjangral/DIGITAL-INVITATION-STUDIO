// Standalone studio drawings. No input images or remote resources.
// Run with sharp available to Node. All coordinates are in the design viewBox.
const sharp = require('sharp');
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
const group = (x,y,s,a,d) => '<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+')">'+d+'</g>';
const path = (d, fill='none', line='#ae7737', w=2) =>
  '<path d="'+d+'" fill="'+fill+'" stroke="'+line+'" stroke-width="'+w+'"/>';
const oval = (x,y,r,h,c) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>';
const rect = (w,h,c) => '<rect width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const gold='url(#gold)',rose='url(#rose)', cream='#fff6df';
const grad=(id,a,b,c)=>'<linearGradient id="'+id+'" x2="85%" y2="100%"><stop stop-color="'+a+'"/><stop offset=".46" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>';
const defs='<defs>'+grad('gold','#b17a36','#f9d99a','#925827')+grad('rose','#ffdec2','#e98e84','#993247')+
 grad('ivory','#f2d6b6','#fffaec','#edd4b3')+grad('wine','#2b0919','#74223b','#31091b')+
 grad('sage','#aab999','#7a9584','#3e615c')+'</defs>';
const bloom=repeat(3,k=>repeat(7,i=>group(0,0,1-k*.28,i*360/7+23*k,
 path('M0 0Q-35 -18 -18 -35Q-1 -44 13 -32Q26 -15 0 0Z',rose,'#ffdfbc',1.2))))+oval(0,0,6,6,gold);
const stem=path('M0 0Q41 -78 16 -156','none','#657458',2)+repeat(8,i=>group(13+9*Math.sin(i*.46),-21-i*17,1-i*.06,i%2?48:-52,
 path('M0 0Q-27 -32 0 -60Q18 -27 0 0','url(#sage)','#56694c',.9)+path('M0 0L0 -47','none','#ecd8aa',1)));
const bouquet=group(0,18,1.1,-42,stem)+group(4,16,1.2,36,stem)+group(0,3,.95,80,stem)+group(-4,6,.9,-83,stem)+
 group(-49,-24,.88,22,bloom)+group(43,-28,1.18,11,bloom)+group(-2,0,1.3,-12,bloom);
const stars=repeat(6,i=>group(i%2?122:-116,i*38-103,.48+.21*(i%3),0,path('M0 -16Q2 -2 11 0Q2 1 0 16Q-2 2 -11 0Q-1 -2 0 -16',gold)));
function palace() {
 return repeat(9,i=>{
   const x=36+i*66,h=[61,96,72,90,135,90,72,96,61][i];
   return group(x,900-h,1,0,path('M-34 160V0H34V160',cream)+
     path('M-33 0Q-44 -22 -14 -40L0 -54L14 -40Q44 -22 33 0Z',gold)+path('M0 -54v-17M-34 7H34M-34 13H34')+
     repeat(3,j=>group((j-1)*20,20,1,0,path('M-7 120V10Q-7 4 0 0Q7 4 7 10V120','#d5a978'))));
 });
}
function paper(name) {
 const floral=name==='garden';
 const arch=path('M42 860V236Q42 85 208 79Q262 76 300 44Q338 76 392 79Q558 85 558 236V860Z','none','#c49c63',3);
 return rect(600,900,floral?'#fff2e7':name==='palace'?'url(#ivory)':'#faf6ed')+
 group(18,18,1,0,path('M0 0H564V864H0Z','none','#b69057',1)) + arch+
 (floral ? group(62,116,1.36,108,bouquet)+group(536,783,1.46,-71,bouquet)+group(38,764,.87,-13,stem)+group(562,135,.87,168,stem) :
 name==='palace'?palace()+group(298,87,.97,0,bouquet) :
 group(300,175,.8,0,stem)+group(303,176,.78,-36,stem)+group(298,770,.51,180,stem));
}
const gift=path('M-74 -30H74V76H-74Z',rose)+path('M-84 -50H84V-16H-84ZM-11 -50H11V76H-11Z',gold)+path('M0 -50C-124 -54 -43 -156 0 -50C43 -156 124 -54 0 -50',gold);
const cake=path('M-86 83H86L66 95H-66Z',gold)+repeat(3,i=>group(0,81-i*38,1-i*.16,0,path('M-76 0V-48H76V0Z',i%2?cream:rose)+path('M-76 -41q19 33 38 0t38 0t38 0t38 0','none',cream,5)))+
 repeat(3,i=>group(23*(i-1),-27,1,0,path('M0 0V-42','none','#9f6047',6)+path('M0 -42Q-15 -50 2 -72Q14 -47 0 -42',gold)));
const ring=path('M-49 20a49 49 0 1 0 98 0a49 49 0 1 0 -98 0M-43 20a43 43 0 1 0 86 0a43 43 0 1 0 -86 0',gold).replace('<path','<path fill-rule="evenodd"');
const flute=path('M-23 -80H23Q26 9 0 6Q-26 9 -23 -80Z',cream)+path('M-21 -55H21Q21 0 0 3Q-21 0 -21 -55',gold)+path('M0 6V72L-24 78H24L0 72','none','#aa6c38',3);
const motifs={
 wedding:group(0,76,1,0,path('M-84 0V-84a84 84 0 0 1 168 0V0M-96 0H96','none','#b98034',6)+group(0,-135,.68,0,bouquet)+group(0,1,.43,0,bouquet)),
 bouquet: group(0,54,.94,0,bouquet),
 engagement:group(-25,8,1.15,-18,ring)+group(26,2,1.12,20,ring+path('M0 -28L-28 -56L-14 -73H14L28 -56Z M-28 -56H28M0 -28L-10 -56L0 -73L10 -56Z','#f7e3c1')),
 birthday:cake, other:gift, anniversary:group(-44,2,1,16,flute)+group(44,2,1,-16,flute),
 reception:group(0,-8,1,0,path('M-96 53A96 96 0 0 1 96 53ZM-108 53H108L86 65H-86Z',gold)+oval(0,-50,12,11,gold)+group(15,62,.46,0,bouquet)),
 'baby-shower':repeat(3,i=>group(0,93,1,i*24-24,path('M0 0V-110')+oval(0,-144,43,55,[rose,gold,'url(#sage)'][i])+oval(-17,-165,6,10,cream)))+group(0,88,.32,0,bloom)
};
async function draw(name,w,h,body,scale=1) {
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w*scale+'" height="'+h*scale+'" viewBox="0 0 '+w+' '+h+'">'+defs+body+'</svg>';
 const {data,info}=await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer({resolveWithObject:true});
 let seed=97;
 for(let i=0;i<data.length;i+=3){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const grain=seed/4294967296*12-6;
   for(let j=i;j<i+3;j++) data[j]=Math.min(255,Math.max(0,data[j]+grain));
 }
 await sharp(data,{raw:info}).webp({quality:93}).toFile('src/assets/images/'+name+'.webp');
}
async function main(){
 for(const [key,art] of Object.entries(motifs)) await draw('art-'+key,320,315,rect(320,315,'#fff9f1')+group(160,160,1,0,stars+art),2);
 const folds=rect(1920,820,'url(#wine)')+repeat(88,i=>path('M'+(i*30-530)+' -100q720 330 120 1080','none','#f8bc8320',1.6));
 await draw('silk',1920,820,folds);
 await draw('hero',1920,820,folds+group(912,380,1,11,path('M-400 -227H400V227H-400Z M-400 -227L0 65L400 -227','url(#ivory)')+oval(0,74,71,71,'url(#wine)')+group(0,74,1,0,bloom))+group(465,680,3,-35,bouquet)+group(1470,312,3,142,bouquet));
 for(const [paperType,id,symbol] of [['garden','luxury-floral',motifs.bouquet],['linen','modern-minimal',motifs.engagement],['palace','royal-wedding',motifs.wedding]]){
   const surface=paper(paperType);
   await draw(paperType,600,900,surface,2);
   await draw(id,718,718,rect(718,718,'url(#ivory)')+group(498,264,1.8,68,stem)+group(91,700,1.7,-12,stem)+group(122,62,.70,-5,rect(600,900,'#976a4b55'))+group(110,45,.70,-5,surface+group(300,395,1.28,0,symbol)+path('M197 567H403M251 585H349')));
 }
}
main().catch(error=>{console.error(error); process.exitCode=1});
