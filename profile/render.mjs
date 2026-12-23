import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';
const dir=new URL('.',import.meta.url),cfg=JSON.parse(await readFile(new URL('config.json',dir)));
const font=await readFile(new URL('../node_modules/jetbrains-mono/fonts/webfonts/JetBrainsMono-Regular.woff2',dir));
const THEMES={light:{bg:'#F1F6FC',line:'#D3DFEF',fg:'#0B1424',sub:'#566A86',s:['#DDE8F6','#B9D3FA','#78AAF5','#1565E0','#0A3D91'],face:['#C3D8F8','#9CC0F6','#6FA2F0','#3F83E8','#1565E0','#0A4AAE','#07306F']},
 dark:{bg:'#0A1019',line:'#1A2638',fg:'#F1F6FC',sub:'#8FA1BC',s:['#0F1929','#0D2F66','#1248A0','#1976F2','#5AA2FF'],face:['#0D2F66','#10418C','#1557B8','#1976F2','#5AA2FF','#9CC7FF','#DCEBFF']}};

// data: real if fetched, otherwise clearly-labelled sample
let data,sample=false;
try{data=JSON.parse(await readFile(new URL('data/github.json',dir)))}catch{
 sample=true;let x=7;const rnd=()=>(x=(x*48271)%2147483647)/2147483647;
 const days=Array.from({length:371},(_,i)=>{const n=rnd()<.45?0:Math.floor(rnd()*9)+1;return{date:new Date(Date.UTC(2025,11,17+i)).toISOString().slice(0,10),count:n,level:Math.ceil(n/2.5)}}).filter(d=>d.date<='2026-12-22');
 data={commits:240,prs:12,issues:5,stars:3,repos:4,followers:2,total:days.reduce((a,d)=>a+d.count,0),days,langs:{JavaScript:55,TypeScript:30,CSS:10,HTML:5}};
}
const recent=data.recent||[];
if(recent[0])cfg.about.unshift([`cập nhật repo ${recent[0].name}`,recent[0].date.split('-').reverse().join('/')]);
for(const l of Object.keys(data.langs).sort((a,b)=>data.langs[b]-data.langs[a]))if(!sample&&cfg.stack.length<16&&!cfg.stack.includes(l))cfg.stack.push(l);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rect=(x,y,w,h,fill,extra='')=>`<rect x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${w}" height="${h}" rx="${Math.min(w,h)*.2}" fill="${fill}" ${extra}/>`;
const pop=(d,c='p')=>`class="${c}" style="animation-delay:${d.toFixed(2)}s"`;
const text=(x,y,s,size,fill,extra='')=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`;

async function card(name,w,h,title,draw,isData=false){
 for(const [mode,t] of Object.entries(THEMES)){
  let body=draw(t,mode);
  if(isData&&sample)body+=text(w-24,h-10,'Dữ liệu mẫu',14,t.sub,'text-anchor="end"');
  const chars=[...new Set((body.match(/>[^<]+</g)||[]).join('').replace(/&(amp|lt|gt|quot);/g,'&<>"')+' ')].join('');
  const b64=(await subsetFont(font,chars,{targetFormat:'woff2'})).toString('base64');
  const css=`@font-face{font-family:J;src:url(data:font/woff2;base64,${b64}) format('woff2')}text{font-family:J,monospace}
.p,.d,.f{transform-box:fill-box;transform-origin:center;animation:p 12s ease-out infinite backwards}.d{animation-name:d}.f{animation-name:f}
.l{stroke-dasharray:1;animation:l 12s linear infinite backwards}.g{opacity:0;animation:g 12s linear infinite}
@keyframes p{0%{opacity:0;transform:scale(0)}4%,88%{opacity:1;transform:scale(1)}93%,100%{opacity:0;transform:scale(0)}}
@keyframes d{0%{opacity:0;transform:translateY(-60px)}5%,88%{opacity:1;transform:translateY(0)}93%,100%{opacity:0}}
@keyframes f{0%{opacity:0;transform:scaleX(0)}5%,88%{opacity:1;transform:scaleX(1)}93%,100%{opacity:0;transform:scaleX(0)}}
@keyframes l{0%{stroke-dashoffset:1}20%,88%{stroke-dashoffset:0;opacity:1}93%,100%{opacity:0}}
@keyframes g{0%,100%{opacity:0}3%{opacity:.55}8%{opacity:0}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
  await writeFile(new URL(`cards/${name}-${mode}.svg`,dir),`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><style>${css}</style><rect x="1" y="1" width="${w-2}" height="${h-2}" rx="16" fill="${t.bg}" stroke="${t.line}" stroke-width="2"/>${body}</svg>`);
 }
}
await mkdir(new URL('cards/',dir),{recursive:true});

// 1. header: line art -> 40x40 squares (darker cell = stronger shade)
const flat=await sharp(new URL(cfg.photo,dir).pathname).flatten({background:'#fff'}).trim().toBuffer();
const px=await sharp(flat).resize(40,40,{fit:'contain',background:'#fff'}).grayscale().raw().toBuffer({resolveWithObject:true});
const F={A:'01110 10001 10001 11111 10001 10001 10001',B:'11110 10001 10001 11110 10001 10001 11110',C:'01110 10001 10000 10000 10000 10001 01110',D:'11110 10001 10001 10001 10001 10001 11110',E:'11111 10000 10000 11110 10000 10000 11111',F:'11111 10000 10000 11110 10000 10000 10000',G:'01110 10001 10000 10111 10001 10001 01110',H:'10001 10001 10001 11111 10001 10001 10001',I:'11111 00100 00100 00100 00100 00100 11111',J:'00111 00010 00010 00010 00010 10010 01100',K:'10001 10010 10100 11000 10100 10010 10001',L:'10000 10000 10000 10000 10000 10000 11111',M:'10001 11011 10101 10101 10001 10001 10001',N:'10001 11001 10101 10011 10001 10001 10001',O:'01110 10001 10001 10001 10001 10001 01110',P:'11110 10001 10001 11110 10000 10000 10000',Q:'01110 10001 10001 10001 10101 10010 01101',R:'11110 10001 10001 11110 10100 10010 10001',S:'01111 10000 10000 01110 00001 00001 11110',T:'11111 00100 00100 00100 00100 00100 00100',U:'10001 10001 10001 10001 10001 10001 01110',V:'10001 10001 10001 10001 10001 01010 00100',W:'10001 10001 10001 10101 10101 11011 10001',X:'10001 10001 01010 00100 01010 10001 10001',Y:'10001 10001 01010 00100 00100 00100 00100',Z:'11111 00001 00010 00100 01000 10000 11111'};
await card('header',1280,420,`${cfg.name}, ${cfg.role}`,t=>{
 let o='';
 for(let y=0;y<40;y++)for(let x=0;x<40;x++){const k=1-px.data[(y*40+x)*px.info.channels]/255;
  o+=rect(40+x*9,30+y*9,8,8,k<.1?t.s[0]:t.face[Math.min(6,Math.floor((k-.1)*10))],pop((x+y)*.03))}
 const letters=[...cfg.name.toUpperCase().slice(0,8)],cols=letters.length*6-1,c=Math.min(18,Math.floor(780/(cols+2))),ox=450,oy=70;
 for(let y=0;y<11;y++)for(let x=0;x<cols+2;x++){
  const i=x-1,on=i>=0&&y>=2&&y<9&&i%6<5&&F[letters[Math.floor(i/6)]]?.split(' ')[y-2][i%6]==='1';
  o+=rect(ox+x*c,oy+y*c,c-3,c-3,t.s[(x*7+y*13+x*y)%11%2],pop((x+y)*.025));
  if(on)o+=rect(ox+x*c,oy+y*c,c-3,c-3,t.s[4],pop(1.2+x*.04))+rect(ox+x*c,oy+y*c,c-3,c-3,t.s[2],`class="g" style="animation-delay:${(4+x*.04).toFixed(2)}s"`)}
 return o+text(ox,oy+11*c+50,cfg.role,30,t.fg)+text(ox,oy+11*c+90,cfg.location,22,t.sub);
});

// 2. about
const ah=80+cfg.about.length*56;
await card('about',1280,ah,'About: '+cfg.about.map(a=>a.join(', ')).join('; '),t=>text(40,44,'git log --graph',20,t.sub)+
 `<path class="l" pathLength="1" d="M52 76V${76+(cfg.about.length-1)*56}" stroke="${t.s[3]}" stroke-width="4"/>`+
 cfg.about.map(([m,d],i)=>{const y=76+i*56,hash=createHash('sha1').update(m).digest('hex').slice(0,7);
  return `<g ${pop(i*.7)}>${rect(42,y-10,20,20,t.s[3])}${text(84,y+7,hash,20,t.s[3])}${text(200,y+7,(i?'':'(HEAD -> main) ')+m,22,t.fg)}${text(1240,y+7,d,18,t.sub,'text-anchor="end"')}</g>`}).join(''));

// 3. stack
const slugs={'Next.js':'Nextdotjs','Node.js':'Nodedotjs','Tailwind CSS':'Tailwindcss','Cloudflare Workers':'Cloudflareworkers'};
await card('stack',1280,40+Math.ceil(cfg.stack.length/8)*140,'Stack: '+cfg.stack.join(', '),t=>cfg.stack.map((n,i)=>{
 const x=28+(i%8)*154,y=28+Math.floor(i/8)*140,ic=icons['si'+(slugs[n]||n[0]+n.slice(1).toLowerCase())];
 const logo=ic?`<path transform="translate(${x+49} ${y+22}) scale(2)" d="${ic.path}" fill="${t.s[3]}"/>`:`<path d="M${x+60} ${y+30}l-16 16 16 16M${x+86} ${y+30}l16 16-16 16" fill="none" stroke="${t.s[3]}" stroke-width="5"/>`;
 const words=n.length>14?n.split(' '):[n];
 return `<g ${pop(i*.15,'f')}>${rect(x,y,146,126,t.s[0])}${logo}${words.map((w,j)=>text(x+73,y+(words.length>1?94:104)+j*18,w,15,t.fg,'text-anchor="middle"')).join('')}</g>`}).join(''));

// 4. stats
const stats=[['Commit/năm',data.commits],['PR',data.prs],['Issue',data.issues],['Sao',data.stars],['Repo',data.repos],...(data.followers!=null?[['Follower',data.followers]]:[])];
const top=Math.log(1+Math.max(...stats.map(s=>s[1]),1));
await card('stats',630,360,'Stats: '+stats.map(s=>s.join(' ')).join(', '),t=>stats.map(([n,v],i)=>{
 const x=18+i*100,k=v?Math.max(1,Math.round(Math.log(1+v)/top*10)):0;let o='';
 for(let j=0;j<k;j++)o+=rect(x+22,286-j*22,46,19,t.s[1+Math.min(3,Math.floor(j/2.5))],pop(i*.25+j*.1,'d'));
 return o+text(x+45,296-k*22,v,24,t.fg,'text-anchor="middle"')+text(x+45,330,n,15,t.sub,'text-anchor="middle"')}).join(''),true);

// 5. languages (largest remainder so squares total exactly 100)
let ls=Object.entries(data.langs).sort((a,b)=>b[1]-a[1]);
if(ls.length>5)ls=[...ls.slice(0,4),['Khác',ls.slice(4).reduce((a,l)=>a+l[1],0)]];
const sum=ls.reduce((a,l)=>a+l[1],0),q=ls.map(([n,v])=>({n,r:v/sum*100,k:Math.floor(v/sum*100)}));
if(sum){let rest=100-q.reduce((a,l)=>a+l.k,0);[...q].sort((a,b)=>(b.r-b.k)-(a.r-a.k)).slice(0,rest).forEach(l=>l.k++)}
await card('languages',630,360,'Ngôn ngữ: '+(q.map(l=>`${l.n} ${l.r.toFixed(0)}%`).join(', ')||'chưa có'),t=>{
 const col=i=>[t.s[4],t.s[3],t.s[2],t.s[1],t.sub][i],cells=q.flatMap((l,i)=>Array(l.k).fill(i));let o='';
 for(let i=0;i<100;i++)o+=rect(30+(i%10)*30,30+Math.floor(i/10)*30,26,26,t.s[0])+(cells[i]!=null?rect(30+(i%10)*30,30+Math.floor(i/10)*30,26,26,col(cells[i]),pop(i*.035)):'');
 return o+q.map((l,i)=>rect(360,54+i*52,18,18,col(i))+text(390,70+i*52,l.n,18,t.fg)+text(390,90+i*52,l.r.toFixed(1)+'%',14,t.sub)).join('')+(sum?'':text(390,180,'Chưa có dữ liệu',18,t.sub))},true);

// 6. streak (a zero today doesn't break the current streak)
const days=data.days;let best=[0,0],run=0;
days.forEach((d,i)=>{run=d.count?run+1:0;if(run>best[1]-best[0])best=[i-run+1,i+1]});
let end=days.length;if(end&&!days[end-1].count)end--;let st=end;while(st&&days[st-1].count)st--;
const fmt=s=>s.split('-').reverse().join('/');
const span=(a,b)=>b>a?`${fmt(days[a].date)} - ${fmt(days[b-1].date)}`:'-';
const info=[['Tổng đóng góp',data.total,span(0,days.length)],['Chuỗi hiện tại',(end-st)+' ngày',span(st,end)],['Chuỗi dài nhất',(best[1]-best[0])+' ngày',span(...best)]];
await card('streak',1280,300,'Streak: '+info.map(i=>i.join(' ')).join(', '),t=>{
 const off=days.length?new Date(days[0].date).getUTCDay():0;let o='';
 days.forEach((d,i)=>{const w=Math.floor((i+off)/7),x=30+w*17,y=80+((i+off)%7)*17;
  o+=rect(x,y,14,14,t.s[d.level],pop(w*.04));
  if(i>=best[0]&&i<best[1])o+=rect(x,y,14,14,t.fg,`class="g" style="animation-delay:${(3+(i-best[0])*Math.min(.25,5/(best[1]-best[0]))).toFixed(2)}s"`)});
 return o+info.map(([n,v,d],i)=>text(970,50+i*90,n,15,t.sub)+text(970,82+i*90,v,30,t.fg)+text(970,104+i*90,d,13,t.sub)).join('')},true);

// 9. footer
await card('footer',1280,130,'git push origin main: Everything up-to-date',t=>{
 let o=text(40,44,'$ git push origin main',20,t.fg);
 for(let i=0;i<50;i++)o+=rect(40+i*24,62,20,20,t.s[1+Math.floor(i/13)],pop(i*.08));
 return o+`<g ${pop(4.3)}>${text(40,112,'Everything up-to-date',18,t.sub)}</g>`});

const cut=s=>{const L=[''];for(const w of s.split(/\s+/)){const i=L.length-1;if((L[i]+' '+w).trim().length<=50)L[i]=(L[i]+' '+w).trim();else L.push(w.slice(0,50))}return L.length>2?[L[0],L[1].slice(0,47)+'...']:L};
if(recent.length)await card('projects',1280,90,'Dự án mới nhất',t=>text(40,54,'ls ~/projects',24,t.fg));
for(const [i,r] of recent.entries())await card('project'+i,630,220,`${r.name}: ${r.desc}`,t=>`<g ${pop(i*.3,'f')}>${text(32,52,r.name.slice(0,36),26,t.s[3])}${cut(r.desc).map((l,j)=>text(32,96+j*28,l,18,t.fg)).join('')}${r.lang?rect(32,168,16,16,t.s[3])+text(56,182,r.lang,16,t.sub):''}${text(598,182,r.tags.join('  ').slice(0,34),15,t.sub,'text-anchor="end"')}</g>`);
const pic=(n,alt,w='100%')=>`<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${n}-dark.svg"><img src="profile/cards/${n}-light.svg" width="${w}" alt="${esc(alt)}"></picture>`;
await writeFile(new URL('../README.md',dir),`<p align="center">
${pic('header',`${cfg.name}: ${cfg.role}, ${cfg.location}`)}
${pic('about','Git log giới thiệu bản thân')}
${pic('stack','Stack: '+cfg.stack.join(', '))}
${pic('stats','Thống kê GitHub','49%')}
${pic('languages','Tỉ lệ ngôn ngữ','49%')}
${pic('streak','Biểu đồ đóng góp và chuỗi ngày')}
${recent.length?pic('projects','Dự án mới nhất')+'\n'+recent.map((r,i)=>`<a href="${esc(r.url)}">${pic('project'+i,r.name,'49%')}</a>`).join('\n'):''}
${pic('footer','git push origin main: Everything up-to-date')}
</p>
`);
console.log('Rendered',sample?'(sample data)':'(real data)');
