'use strict'
const $=i=>document.getElementById(i),all=s=>[...document.querySelectorAll(s)],on=(id,fn)=>$(id).addEventListener('click',fn)
const txt=(id,v)=>$(id).textContent=v, show=(id,v)=>$(id).hidden=!v, goto=id=>$(id).scrollIntoView({block:'start'})
const D=JSON.parse($('payload').textContent),N=9801,cols=121,ss=D.sample
const decode=k=>Uint8Array.from(atob(D.assets[k][1]),c=>c.charCodeAt(0))
const raw=k=>new TextDecoder().decode(decode(k))
const ply=s=>s.replaceAll('\r','').trim().split('end_header\n')[1].split('\n').map(r=>r.trim().split(/\s+/).map(Number))
let clouds=['A','B'].map(k=>ply(raw(k))),pairSource='随包合成点云'
const mask=[],locs=new Int32Array(N).fill(-1),rs=[],core=[],rim=[]
for(let j=-40,i=0;j<=40;j++)for(let x=-60;x<=60;x++,i++)if(Math.abs(x+22)<=16&&Math.abs(j)<=16){
 const m=mask.length,r=(x+22)**2+j*j;mask.push(i);locs[i]=m;rs.push(r)
 if(r<=16)core.push(m);if(r>=144&&r<=225)rim.push(m)
}
const f=(n,d=5)=>n==null?'待核':n.toFixed(d),num=n=>n.toLocaleString('en-US'),word=(n,d=4)=>f(n,d).replace('-','−')
const truth=k=>mask.map(i=>clouds[k][i][2])
const at=(h,set)=>set.reduce((v,k)=>v+h[k],0)/set.length
const score=h=>h.every(Number.isFinite)?at(h,core)-at(h,rim):null
const classify=(a,b)=>a==null?'待核':a>=.2?(b>=.2?'有峰相符':'添峰'):(b>=.2?'漏峰':'无峰相符')
const modelNames=['原始网格','假设补峰'],refNames=['A','B'],labels={yes:'确认有左峰，批准补回',no:'确认没有左峰',hold:'暂不确认原形，补取独立证据',pass:'可见坐标相同，已生成共同网格',unsure:'需重新核对输入或网格'}
function evaluate(r){
 const base=mask.map(i=>r.surface[i])
 const proposed=base.map((v,k)=>v===null?null:Number((v+.42*Math.max(1-rs[k]/144,0)**3).toFixed(9)))
 if(!Array.isArray(r.proposed)||r.proposed.length!==mask.length||r.proposed.some((v,k)=>!near(v,proposed[k])))throw Error('对照假设与实验版本不符')
 const rows=[]
 for(const [m,z] of [base,proposed].entries())for(const b of [0,1]){
  const ref=truth(b),diff=z.map((v,i)=>v==null?null:v-ref[i]),abs=diff.filter(Number.isFinite).map(Math.abs),s=score(z),t=score(ref)
  rows.push({m,b,hits:abs.length,score:s,truth:t,verdict:classify(s,t),mae:abs.length?abs.reduce((a,b)=>a+b,0)/abs.length:null,max_abs:abs.length?Math.max(...abs):null,diff})
 }
 return rows
}
const near=(a,b)=>a===null||b===null?a===b:Number.isFinite(a)&&Math.abs(a-b)<2e-8
function validate(r){
 if(r.version!==ss.version||r.author!==ss.author||r.visible!==ss.visible||r.refs?.A!==ss.refs.A||r.refs?.B!==ss.refs.B||r.full!==N||r.removed!==1089||r.threshold!==.20)throw Error('输入指纹或练习版本不匹配')
 if(!Array.isArray(r.surface)||r.surface.length!==N||r.surface.some(x=>x!==null&&(!Number.isFinite(x)||Math.abs(x)>3))||!Array.isArray(r.rows)||r.rows.length!==4||typeof r.mesh!=="string"||!/^[a-f0-9]{64}$/.test(r.mesh)||![r.vertices,r.faces].every(v=>Number.isSafeInteger(v)&&v>0)||![r.open3d,r.python,r.numpy].every(v=>typeof v==='string'&&/^[0-9a-zA-Z.+-]{1,30}$/.test(v)))throw Error('采样或运行元数据不完整')
 const expected=evaluate(r)
 for(const [k,x] of expected.entries()){
  const a=r.rows[k]
  if(a.hits!==x.hits||a.total!==1089||a.ref!==refNames[x.b]||a.candidate!==['Open3D','假设补峰'][x.m]||a.verdict!==x.verdict||['score','truth','mae','max_abs'].some(t=>!near(a[t],x[t])))throw Error('网格采样无法复算报告中的数值')
 }
 return expected
}
let step=0,masked=false,loaded=false,locked=false,signed=null,seen=false,first='',run=ss,source='随包实跑示例',rows=validate(ss),ref=0,model=0
let isSlice=false,yaw=.32,toastTimer
const msg=v=>{txt('toast',v);show('toast',true);clearTimeout(toastTimer);toastTimer=setTimeout(()=>show('toast',false),3100)}
const choose=name=>document.querySelector('input[name="'+name+'"]:checked')?.value||''
function save(filename,bytes,type='application/octet-stream'){
 const a=document.createElement('a');a.download=filename;a.href=URL.createObjectURL(new Blob([bytes],{type}))
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const textfile=(n,s)=>save(n,'\ufeff'+s,'text/plain;charset=utf-8')
function csv(){
 const lines=[['x','y','参考A','参考B','网格高度','假设补峰高度','网格减A','网格减B','假设减A','假设减B','取样范围']]
 mask.forEach((i,k)=>lines.push([clouds[0][i][0],clouds[0][i][1],clouds[0][i][2],clouds[1][i][2],run.surface[i],run.proposed[k],...rows.map(r=>r.diff[k]===null?'':r.diff[k].toFixed(9)),rs[k]<=16?'中心':rs[k]>=144&&rs[k]<=225?'外环':'其余']))
 save('audit.csv','\ufeff'+lines.map(r=>r.join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
all('[data-dl]').forEach(b=>{
 const k=b.dataset.dl
 if(k==='bundle'&&!D.assets.bundle){b.textContent='实验包已解压';b.disabled=true;return}
 b.onclick=()=>{if(k==='csv')csv();else save(D.assets[k][0],decode(k))}
})
const goGuide=()=>goto('manual')
on('jump',goGuide);on('howto',goGuide);on('goLab',()=>goto('anchor'))
const win=$('cmd').textContent
all('[data-os]').forEach(b=>b.onclick=()=>{all('[data-os]').forEach(a=>a.setAttribute('aria-pressed',a===b))
 txt('cmd',b.dataset.os==='win'?win:'python3.11 -m venv .venv\n.venv/bin/python -m pip install -r requirements.txt\n.venv/bin/python lab.py')})
on('copy',async()=>{try{await navigator.clipboard.writeText($('cmd').textContent);msg('已复制命令')}catch{const r=document.createRange();r.selectNodeContents($('cmd'));getSelection().removeAllRanges();getSelection().addRange(r);msg('命令已选中，请复制')}})
function confirmBox(title,body,fn){txt('dlgTitle',title);txt('dlgText',body);$('ok').onclick=()=>{$('confirm').close();fn()};$('confirm').showModal()}
on('cancel',()=>$('confirm').close());on('reset',()=>confirmBox('要清空本次练习吗？','请先下载需要保留的记录。重新开始后，选择与输入会被清空。',()=>location.reload()))
$('pair').onchange=async e=>{
 const files=[...e.target.files]
 if(masked)return
 $('mask').disabled=true
 try{
  if(files.length!==2)throw Error()
  const rawPair=await Promise.all(files.map(x=>{if(x.size>500000)throw Error();return x.text()}))
  let norm=rawPair.map(x=>x.replaceAll('\r','').trim())
  if(norm[0]===raw('B').trim())norm.reverse()
  if(!norm.every((x,i)=>x===raw(i?'B':'A').trim()))throw Error()
  clouds=norm.map(ply);pairSource='读者载入随包 A、B，文件一致';txt('checkPair','两份 XYZ 文件与本练习一致。')
 }catch{txt('checkPair','未采用所选文件。请选择原始 A、B 各一份，当前仍使用内置点云。');clouds=['A','B'].map(k=>ply(raw(k)));pairSource='随包合成点云'}finally{$('mask').disabled=false}
}
function calcMask(){
 if(masked){go(1);return}
 const visible=clouds.map(pts=>pts.filter((_,i)=>locs[i]===-1))
 if(visible.some(p=>p.length!==8712)||visible[0].some((p,i)=>p.some((t,j)=>t!==visible[1][i][j]))){txt('msg','可见坐标不一致，已停止。');return}
 masked=true;$('pair').disabled=true;txt('maskNote','核对通过。两份各剩 8,712 点，逐行比较 26,136 个坐标值，差异为 0。只需重建一次。')
 show('personal',false);show('maskNote',true);txt('mask','用共同输入重建　→');render()
}
on('mask',calcMask)
function activate(r,name){
 if(locked)return
 const t=validate(r);run=r;source=name;rows=t;loaded=true;isSlice=false
 txt('loadNote',name+' · '+num(r.vertices)+' 个顶点，'+num(r.faces)+' 个三角面。缺口命中 '+t[0].hits+' / 1089。')
 show('initial',true);show('compute',false);render();goto('anchor')
}
on('compute',()=>activate(ss,'随包实跑示例'))
$('loadRun').onchange=async e=>{
 const file=e.target.files[0];if(!file||locked)return
 try{if(file.size>1500000)throw Error();const r=JSON.parse(await file.text());if(locked)return;activate(r,'读者导入的复跑文件')}
 catch{txt('loadNote','未采用此文件。请使用本版脚本成功生成的 out/run.json，确认指纹、采样和统计一致。'+(loaded?'仍显示上次成功载入的结果。':''))}
 e.target.value=''
}
on('reveal',()=>{
 if(!locked){first=choose('guess');if(!first){msg('先选一项初判。');return}
 locked=true;all('input[name=guess],#loadRun').forEach(x=>x.disabled=true);$('loadRun').parentElement.hidden=true;txt('reveal','回看对照　→');isSlice=true;ref=1;model=0}
 go(2)
})
on('toSign',()=>go(3));on('signAgain',()=>go(3));on('backCmp',()=>go(2));on('toMatrix',()=>goto('compare'))
all('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step))
all('[data-ref],[data-model]').forEach(b=>b.onclick=()=>{if(b.hasAttribute('data-ref'))ref=+b.dataset.ref;else model=+b.dataset.model;render();if(innerWidth<799)goto('anchor')})
function go(n){
 if(n===1&&!masked||n>1&&!locked)return
 step=n;render();goto('anchor')
}
function render(){
 all('[data-step]').forEach((b,i)=>{b.disabled=i===1&&!masked||i>1&&!locked;if(step===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})
 show('work',step!==3);show('compare',step===2);show('sign',step===3)
 for(let i=0;i<3;i++)show('p'+i,i===step)
 if(step===3){txt('summary',source+'　·　初判为“'+labels[first]+'”。签署后可下载四组指标、你的判断和作者批注。');return}
 const recon=step>0&&loaded,reveal=step===2,sel=rows[model*2+ref]
 txt('viewTitle',reveal?modelNames[model]+' × '+refNames[ref]:recon?'重建网格 · 采样':'共同可见区'+(masked?'':'预览'))
 const stats=reveal?[['候选高差',word(sel.score)],['参考高差',word(sel.truth)],['结构判读',sel.verdict]]:recon?[['网格顶点',num(run.vertices)],['三角面',num(run.faces)],['缺口命中',num(sel.hits)]]:[['每份原始点',num(N)],[masked?'已遮挡':'预定遮挡','1,089'],[masked?'两份可见点差异':'每份可见点',masked?'0':'8,712']]
 $('vstats').innerHTML=stats.map(([k,t])=>'<div><span>'+k+'</span><b>'+t+'</b></div>').join('')
 $('legend').innerHTML=(!recon?[['#6fe6df','可见点'],['#ffb467','遮挡区']]:reveal?[['#64e5dc','待验高度'],['#ffba65','参考 '+refNames[ref]],['#98afbf','遮挡区边界']]:[['#66e7dc','网格采样'],['#ffba65','原遮挡区']]).map(a=>'<span><i style="background:'+a[0]+'"></i>'+a[1]+'</span>').join('')
 if(reveal){
  all('[data-ref]').forEach((b,i)=>b.setAttribute('aria-pressed',i===ref));all('[data-model]').forEach((b,i)=>b.setAttribute('aria-pressed',i===model))
  $('result').className=sel.verdict.includes('相符')?'':'warn'
  $('result').innerHTML='<b>'+sel.verdict+'</b>　高差阈值 0.20<br>缺口命中 '+sel.hits+' / 1089　·　MAE '+f(sel.mae)
  matrix()
 }
 draw()
}

function finding(){
 const [a,,c]=rows
 if(a.hits!==1089)return '本次缺口有未命中的射线，只报告已命中点的误差。四项结构结论均待核，不能直接沿用随包示例的判决。'
 return '看无左峰的 A。人为补峰后，平均绝对误差从 '+f(a.mae)+' 变为 '+f(c.mae)+'，最大绝对误差从 '+f(a.max_abs)+' 变为 '+f(c.max_abs)+'，判读为“'+c.verdict+'”。'+(a.mae>c.mae&&c.verdict==='添峰'?'若只按平均误差选优，就会接受一个添出了假峰的结果。':'误差和峰形需要分开验收。')
}
function matrix(){
 $('matrix').replaceChildren()
 const colors=[[255,244,223],[255,196,101],[221,87,51],[113,24,57]]
 rows.forEach((x,k)=>{
  const el=document.createElement('button')
  el.setAttribute('aria-pressed',k===model*2+ref)
  el.innerHTML='<canvas width="33" height="33" aria-label="绝对误差图"></canvas><span class="col0"><b>'+modelNames[x.m]+' × '+refNames[x.b]+'</b></span>'+[['平均绝对误差',x.mae],['最大绝对误差',x.max_abs],['候选高差',x.score]].map(([n,v])=>'<span><small>'+n+'</small><b>'+f(v)+'</b></span>').join('')+'<span class="flag '+(x.verdict.includes('相符')?'':'bad')+'">'+x.verdict+'</span>'
  const ctx=el.firstChild.getContext('2d')
  x.diff.forEach((a,i)=>{
   const t=Math.min(2.99999,Math.abs(a)*5),p=Math.floor(t)
   ctx.fillStyle=a===null?'#84949a':'rgb('+colors[p].map((m,u)=>Math.round(m+(colors[p+1][u]-m)*(t-p))).join(',')+')'
   ctx.fillRect(i%33,32-Math.floor(i/33),1,1)
  })
  el.onclick=()=>{ref=x.b;model=x.m;isSlice=true;render();goto('anchor')}
  $('matrix').append(el)
 })
 txt('finding',finding())
}
const cv=$('canvas'),ctx=cv.getContext('2d')
let drag=null
on('orbit',()=>{isSlice=false;draw()});on('sliceBtn',()=>{isSlice=true;draw()});on('resetCam',()=>{yaw=.32;isSlice=false;draw()})
const rotate=v=>{yaw=Math.max(-1.28,Math.min(1.28,v));draw()}
cv.onpointerdown=e=>{if(!isSlice){drag=[e.clientX,yaw];cv.setPointerCapture(e.pointerId)}}
cv.onpointermove=e=>{if(drag)rotate(drag[1]+(e.clientX-drag[0])*.007)}
cv.onpointerup=cv.onpointercancel=()=>drag=null
cv.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();rotate(yaw+(e.key==='ArrowLeft'?-.1:.1))}}
function draw(){
 if(step===3||!cv.clientWidth)return
 for(const id of ['orbit','sliceBtn'])$(id).setAttribute('aria-pressed',id==='sliceBtn'?isSlice:!isSlice)
 txt('vHint',isSlice?'中心剖面 · y = 0':'左右拖动旋转')
 const W=cv.clientWidth,H=cv.clientHeight,dpr=Math.min(devicePixelRatio||1,2)
 cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.scale(dpr,dpr)
 const recon=step>0&&loaded,showRef=step===2,small=W<510
 const pred=i=>!recon?(locs[i]===-1?clouds[0][i][2]:null):showRef&&model===1&&locs[i]!==-1?run.proposed[locs[i]]:run.surface[i]
 const gt=i=>clouds[ref][i][2]
 const line=(a,b,c,w=1,d=[])=>{ctx.beginPath();ctx.setLineDash(d);ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();ctx.setLineDash([])}
 function label(x,y,t,color,align='center',size=small?11:13){ctx.textAlign=align;ctx.textBaseline='middle';ctx.font='500 '+size+'px "Segoe UI","Microsoft YaHei",sans-serif';ctx.fillStyle=color;ctx.fillText(t,x,y)}
 const gold='#ffb95d',mint='#72f2d5',soft='#91b6c5'
 if(isSlice){
  const L=small?32:51,R=W-(small?17:32),B=H-37,T=21
  const x=v=>L+(v+1.5)/3*(R-L),y=z=>T+(.86-z)/1.1*(B-T)
  ctx.fillStyle='#efa34a15';ctx.fillRect(x(-.95),T,x(-.15)-x(-.95),B-T)
  for(const v of [-.95,-.15])line([x(v),T],[x(v),B],soft,1,[4,4])
  for(const v of [-.2,0,.2,.4,.6,.8]){line([L,y(v)],[R,y(v)],'#85abb937');label(L-6,y(v),v.toFixed(1),soft,'right',11)}
  for(const v of [-1.5,-1,-.5,0,.5,1,1.5])label(x(v),B+11,String(v),soft,'center',11)
  label(x(-.55),T+9,recon?'待验区':'遮挡区',gold)
  function curve(fn,color,dash,width){
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.setLineDash(dash);ctx.beginPath();let go=false
   for(let i=40*cols;i<41*cols;i++){const v=fn(i);if(v==null){go=false;continue}
    const p=x(clouds[0][i][0]);go?ctx.lineTo(p,y(v)):ctx.moveTo(p,y(v));go=true}
   ctx.stroke();ctx.setLineDash([])
  }
  curve(pred,mint,[],2.8)
  if(showRef)curve(gt,gold,[6,4],2)
  label(L,9,'高度 z',soft,'left',11);return
 }
 for(let i=13;i<W;i+=22)for(let j=15;j<H;j+=22){ctx.fillStyle='#88c3d623';ctx.fillRect(i,j,1.15,1.15)}
 const c=Math.cos(yaw),s=Math.sin(yaw),scale=Math.min(W*.915/(3*c+2*Math.abs(s)),H*.88/(.49*(3*Math.abs(s)+2*c)+.47))
 const proj=(x,y,z)=>[W*.5+scale*(c*x-s*y),H*.565-scale*(.49*(s*x+c*y)+.93*z)]
 const xy=(i,z)=>proj(clouds[0][i][0],clouds[0][i][1],z)
 const rimPath=()=>{ctx.beginPath();for(const [i,a] of [[-.9625,-.4125],[-.1375,-.4125],[-.1375,.4125],[-.9625,.4125]])ctx.lineTo(...proj(i,a,0));ctx.closePath()}
 for(let k=-6;k<=6;k++)line(proj(k/4,-1,-.063),proj(k/4,1,-.063),'#5199b030',.75)
 for(let k=-4;k<=4;k++)line(proj(-1.5,k/4,-.063),proj(1.5,k/4,-.063),'#5199b030',.75)
 if(!recon){rimPath();ctx.fillStyle='#ce8c3138';ctx.fill()}
 const ps=Array.from({length:N},(_,i)=>{const z=pred(i);return z==null?null:xy(i,z)})
 const hue=z=>z<0?'#90aafe':z<.06?'#55c8ce':z<.23?'#59dfd1':z<.54?'#6ef7ce':'#c4f4ac'
 ctx.lineJoin='round'
 for(let row=80;row>=0;row--){
  for(let u=0;u<121;u++){
   const col=s>=0?120-u:u,i=row*121+col,v=ps[i];if(!v)continue
   const z=pred(i),cl=hue(z)
   if(row<80&&col<120&&ps[i+1]&&ps[i+121]&&ps[i+122]){
    ctx.fillStyle=z<0?'#1b3655':z>.3?'#145650':'#0d3644';ctx.beginPath()
    ctx.moveTo(...v);for(const a of [i+1,i+122,i+121])ctx.lineTo(...ps[a]);ctx.closePath();ctx.fill()
   }
   ctx.globalAlpha=recon?.64:.34
   if(col<120&&ps[i+1]&&(!recon||row%2===0))line(v,ps[i+1],cl,.73)
   if(row<80&&ps[i+121]&&(!recon||col%2===0))line(v,ps[i+121],cl,.73)
   ctx.globalAlpha=1;ctx.fillStyle=cl
   const size=recon?1:small?1.1:1.6
   ctx.fillRect(v[0]-size/2,v[1]-size/2,size,size)
  }
 }
 rimPath();ctx.setLineDash([6,4]);ctx.strokeStyle=showRef?soft:gold;ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([])
 if(showRef){
  for(let j=24;j<=56;j+=3)for(let a=22;a<54;a++){const i=j*121+a;line(xy(i,gt(i)),xy(i+1,gt(i+1)),gold,.95)}
  for(let a=22;a<=54;a+=4)for(let j=24;j<56;j++){const i=j*121+a;line(xy(i,gt(i)),xy(i+121,gt(i+121)),gold,.85)}
 }
 const [px,py]=proj(-.55,0,showRef?gt(40*121+38):recon?pred(40*121+38)??0:0)
 const y1=Math.max(py-(small?45:66),19),x1=Math.max(50,px-(small?19:30))
 line([px,py],[px,y1+15],gold);line([px,y1+15],[x1,y1+15],gold)
 ctx.fillStyle=gold;ctx.beginPath();ctx.arc(px,py,3,0,Math.PI*2);ctx.fill()
 const lab=showRef?'参考 '+refNames[ref]:recon?'重建区':'33 × 33'
 ctx.fillStyle='#142b35';ctx.fillRect(x1-33,y1-11,66,23)
 label(x1,y1,lab,gold)
 const origin=[small?29:42,H-23]
 for(const [i,j,z,t,cl] of [[1,0,0,'x',mint],[0,1,0,'y',soft],[0,0,1,'z',gold]]){
  const dx=(i*c-j*s)*21,dy=-((i*s+j*c)*.55+z)*23
  line(origin,[origin[0]+dx,origin[1]+dy],cl,1.4);label(origin[0]+dx*1.4,origin[1]+dy*1.4,t,cl,'center',11)
 }
}
new ResizeObserver(()=>draw()).observe(cv)

for(const key of ['onA','onB'])for(const t of ['请选择','有峰相符','无峰相符','漏峰','添峰','待核'])$(key).add(new Option(t,t==='请选择'?'':t))
function authorText(){
 return '本次原网格对 A 为“'+rows[0].verdict+'”，对 B 为“'+rows[1].verdict+'”。人为补峰对 A 为“'+rows[2].verdict+'”，对 B 为“'+rows[3].verdict+'”。'+finding()+' “相符”只核对这里约定的局部高差分类。'
}
function answers(){return Object.fromEntries([...new FormData($('form'))].map(([k,v])=>[k,v.trim()]))}
function note(a){
 return '输入验收　'+(a.same==='pass'?'与示范一致':'你保留了补核意见')+'。原网格对 B　你选“'+a.onB+'”，复算为“'+rows[1].verdict+'”。假设补峰对 A　你选“'+a.onA+'”，复算为“'+rows[2].verdict+'”。关于原形，'+(a.final==='hold'?'你和作者都保留判断。':'作者会先要求独立补测。')
}
function snapshot(final){
 const a=answers()
 return {version:ss.version,topic:document.title,author:ss.author,scope:'工业 RSI 个人研究 · 新合成教学材料，无现场或签约效力。',state:final?'练习签署':'草稿',timestamp:new Date().toISOString(),signer:a.signer||'未署名',reviewer:a.peer||'待复核',priorDemo:seen,
  input:pairSource,run:source,open3d:run.open3d,numpy:run.numpy,python:run.python,vertices:run.vertices,faces:run.faces,visibleSHA256:run.visible,meshSHA256:run.mesh,referenceSHA256:ss.refs,mask:'A、B 各 9801 点，各移除 1089 点。8712 点可见输入同序相同。',rule:'中心半径 ≤ 0.10，外环半径 0.30 至 0.375。均值之差 ≥ 0.20 记有峰。缺口射线未命中记待核。',initial:labels[first],
  metrics:rows.map(x=>({candidate:modelNames[x.m],reference:refNames[x.b],hits:x.hits,total:1089,mae:x.mae,max_abs:x.max_abs,delta:x.score,referenceDelta:x.truth,verdict:x.verdict})),
  reader:{input:labels[a.same],onB:a.onB,onA:a.onA,original:labels[a.final],decision:a.opinion,change:a.condition},
  ...(final?{comparison:note(a),authorReview:authorText(),condition:$('author').querySelectorAll('p')[3].innerText||$('author').querySelectorAll('p')[3].textContent}:{} )
 }
}
function format(x){
 const a=x.reader
 return ['# 工业点云重建验收单 · '+x.state,'','杨凯迪（Cody） · 工业 RSI 个人研究教学案例','版本 '+x.version+'　记录时间 '+x.timestamp,'练习署名　'+x.signer+'　复核人　'+x.reviewer,x.priorDemo?'签署前已看作者示范':'本次填写前未在表单打开示范','','## 输入与复跑',x.input+' / '+x.run,x.mask,'Python '+x.python+' · Open3D '+x.open3d+' · NumPy '+x.numpy,'网格 '+x.vertices+' 个顶点，'+x.faces+' 个三角面。','可见输入 SHA-256 '+x.visibleSHA256,'网格 SHA-256 '+x.meshSHA256,'参考 A SHA-256 '+x.referenceSHA256.A,'参考 B SHA-256 '+x.referenceSHA256.B,x.rule,'','## 四组结果','','| 待验结果 | 参考 | 缺口命中 | 平均绝对误差 | 最大误差 | 候选高差 | 参考高差 | 判读 |','|---|---|---|---|---|---|---|---|',...x.metrics.map(r=>'| '+[r.candidate,r.reference,r.hits+'/1089',f(r.mae),f(r.max_abs),f(r.delta),f(r.referenceDelta),r.verdict].join(' | ')+' |'),'','## 读者意见','揭开参考前的初判　'+x.initial,'输入　'+(a.input||'未填'),'原网格对 B　'+(a.onB||'未填'),'假设补峰对 A　'+(a.onA||'未填'),'原形　'+(a.original||'未填'),'处理意见　'+(a.decision||'未填'),'改判条件　'+(a.change||'未填'),...(x.comparison?['','## 杨凯迪（Cody）批注',x.comparison,x.authorReview,'我只接受本次网格和合成样例评分。单凭剩余点，不能确定被遮挡的原形。',x.condition]:[]),'',x.scope,'人为凸起是反事实对照，不是新增观测。此单不能作为生产设备或现场精度证明。'].join('\n')
}
function viewDemo(){txt('authorResult',authorText());show('author',true);goto('author')}
on('see',()=>confirmBox('先查看杨凯迪的意见？','已填内容会保留，验收单将注明签署前看过作者示范。',()=>{seen=true;viewDemo()}))
on('draft',()=>textfile('验收草稿.md',format(snapshot(false))))
$('form').onsubmit=e=>{
 e.preventDefault();if(signed)return
 const a=answers()
 for(const key of ['same','onB','onA','final','opinion','condition','signer']){
  if(!a[key]){txt('invalid','还有项目未填写，请完成判断、验收意见、改判条件和署名。');document.querySelector('[name="'+key+'"]').focus();return}
 }
 txt('invalid','');signed=snapshot(true)
 txt('signature','已签署 · '+signed.signer+'　复核人 · '+signed.reviewer+'　'+new Date(signed.timestamp).toLocaleString('zh-CN')+'\n'+(seen?'先看作者示范':'先独立填写')+'\n输入　'+signed.reader.input+'\n原形　'+signed.reader.original+'\n处理意见　'+a.opinion+'\n改判条件　'+a.condition)
 txt('signedRows',signed.metrics.map(x=>x.candidate+' × '+x.reference+'　'+x.verdict+'　MAE '+f(x.mae)+'　最大误差 '+f(x.max_abs)).join('\n'))
 txt('diff',signed.comparison);txt('authorResult',signed.authorReview)
 show('form',false);show('author',true);show('receipt',true);goto('sign')
}
on('download',()=>textfile('工业点云验收单-v1.0.md',format(signed)));on('json',()=>save('receipt.json',JSON.stringify(signed,null,2),'application/json'))
on('print',()=>window.print())
$('form').reset();all('[name=guess]').forEach(e=>e.checked=false)
show('lab',true);render()

