(function () {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const all=selector=>[...document.querySelectorAll(selector)];
  const icon=id=>`<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  const root='https://iqfgc.com/about/cody/';
  const paper='https://doi.org/10.5281/zenodo.25471936';
  const {industrial,geo,pairs}=window.EVIDENCE;
  const trio = [['2-D-U1','P07'],['2-D-U1','P08'],['1-D-U3','P02']].map(
    ([id,brand])=>pairs.find(r=>r.answer===id && r.brand===brand));
  const roles={example:'仅作举例',other:'其他候选',priority:'优先推荐'};
  const links={inline:'正文引用',panel:'仅面板',unlinked:'无对应链接'};
  const roleKeys=['priority','other','example'];
  const linkKeys=Object.keys(links);
  const dataInline=pairs.filter(r=>r.link==='inline');
  const dataPriority=pairs.filter(r=>r.role==='priority');
  const overlap=dataInline.filter(r=>r.role==='priority').length;
  const pitch='杨凯迪（Cody） · 深圳市千帆共创科技有限公司 CTO、TEAM AGENT 项目负责人、千帆 GEO 产品负责人';
  const tasks=[
    {
      name:'工业 RSI',tag:'工业点云　/　杨凯迪个人研究',credit:'个人研究 · 杨凯迪（Cody）',type:'合成模型',
      src:root+'research/industrial-rsi/',srcLabel:'工业 RSI 研究手记',
      question:'只看三次读数，能确定左峰存在吗？',
      intro:'切换两种候选曲面，观察三个探针的读数。假如只拿到这三个数，你会怎么判断？',
      choices:['能确定有左峰','能确定没有左峰','现有读数不足以判断'],correct:2,
      title:'两种峰形，三次读数完全相同',
      evidence:'仅右峰和双峰的三组分项分别相加，得到的三个精确读数逐项相等，差值均为零。',
      why:'选“有”，会给 A 凭空添一座峰。选“没有”，会漏掉 B 的左峰。只看这三个数，任何确定的回答都会在其中一个情形下出错。',
      limit:'这对合成曲面说明存在歧义。不能由此推算现场误差，也不能说所有三次测量都没用。',
      lookup:'公开单对反例 · A 仅右峰 / B 双峰',verify:'查看分项复算',next:'继续 GEO-RSI'
    },
    {
      name:'GEO-RSI',tag:'AI 搜索归因　/　千帆 GEO 团队研究',credit:'千帆 GEO 团队研究 · 杨凯迪（Cody）负责产品决策与解读',type:'合成对照',
      src:root+'research/geo-rsi/',srcLabel:'GEO-RSI 研究手记',
      question:'换一组页面，只加这句话就能通过吗？',
      intro:'三页同时改过，回答引用了新增的身份核实说明。两种情形的前四组引文核验结果相同。',
      choices:['两种情形一定都会通过','两种情形一定都不会通过','凭前四组结果无法确定'],correct:2,
      title:'历史相同，新组合却出现分歧',
      evidence:'A 和 B 前四组均为未通过、通过、通过、未通过。新组合只加同一句话，A 从未通过变为通过，B 仍未通过。',
      why:'历史记录无法排除 A 或 B。看见回答引用了新句子，只能确认它被采用，不能据此把改善单独归功于它。',
      limit:'实验只核对引文是否合格。合成对照无法预测平台排名，也没有证明这句话永远无效。',
      lookup:'团队离线合成对照 · 四组旧结果及一组新组合',verify:'对照两种情形',next:'继续推荐判读'
    },
    {
      name:'推荐判读',tag:'判读练习　/　千帆共创公开数据',credit:'数据 · 深圳市千帆共创科技有限公司　｜　判读练习 · 杨凯迪（Cody）',type:'公开脱敏数据',
      src:paper,srcLabel:'机构报告与配对表',
      question:'三条都有正文链接，谁被优先推荐了？',
      intro:'看配对表里的角色备注。请只判断展示的三条记录，同一品牌在不同回答中的角色可能不同。',
      choices:trio.map(r=>`${r.brand}　${r.answer}`),correct:trio.findIndex(r=>r.role==='priority'),
      title:'只有 P08 被列为优先试跑候选',
      evidence:`三条记录中 P07 仅作举例，P08 优先推荐，P02 是其他候选。全表 ${dataInline.length} 条正文引用中有 ${overlap} 条优先推荐。`,
      why:`同一份回答 2-D-U1 给 P07 和 P08 都附了链接，前者提醒核实，后者建议优先试跑。另一份回答 1-D-U3 里，P02 只是备选。`,
      limit:'21 条配对来自 7 份回答，不代表 21 个独立用户或平台整体推荐概率。原始回答没有随表公开。',
      lookup:'brand_pairs.csv · 2-D-U1/P07、2-D-U1/P08、1-D-U3/P02',verify:'核对全部 21 条记录',next:'整理判断记录'
    }
  ];
  let index=0,shape='b',probe=0,view='after',filter='inline';
  const state=tasks.map(()=>({pick:null,reason:'',done:false,note:'',next:'',review:''}));
  const fmt=s=>{const [n,d]=s.split('/').map(Number);return (n/d).toFixed(6)};
  const ext=(path,txt)=>`<a href="${path}" target="_blank" rel="noopener noreferrer">${txt} ${icon('out')}</a>`;
  const seg=(key,options,current)=>`<div class="segment">${Object.entries(options).map(([k,t])=>`<button data-${key}="${k}" aria-pressed="${current===k}">${t}</button>`).join('')}</div>`;
  function setFigure(){
    const done=state[index].done;
    if(index===0){
      $('#figure').innerHTML=`<div class="fig-top"><strong>候选曲面</strong>${seg("shape",{a:'A　仅右峰',b:'B　双峰'},shape)}</div>
        <div class="plot"><canvas width="1300" height="690" role="img"></canvas></div>
        <div class="caption"><i></i>探针位置<span>合成曲面示意，读数不代表峰高</span></div>
        <div class="readings">${['左探针','右探针','参考位置'].map((label,i)=>`<button data-probe="${i}" aria-pressed="${probe===i}"><span><b>0${i+1}</b>${label}</span><strong>${fmt(industrial[shape][i])}</strong></button>`).join('')}</div>`;
      refreshSurface();
    }else if(index===1){
      $('#figure').innerHTML=`<div class="fig-top"><strong>引文核验结果</strong><small>离线合成对照</small></div>
      <div class="matrix"><div class="row head"><span>对照组</span><b>情形 A</b><b>情形 B</b></div>
      ${geo.a.map((v,i)=>`<div class="row"><span>对照 0${i+1}</span>${verdict(v)}${verdict(geo.b[i])}</div>`).join('')}
      <div id="future" class="row"><span>新组合</span><span>待揭晓</span><span>待揭晓</span></div></div>
      <div id="tip">${done?seg("view",{before:'加句前',after:'加句后'},view):'先判断，再揭开新组合的核验结果。'}</div>`;
      if(done) updateFuture();
    }else{
      $('#figure').innerHTML=`<div class="fig-top"><strong>品牌与回答配对表</strong><small>抽取 3 / 21 条</small></div>
        <div class="excerpt">${trio.map(r=>`<div><div class="pair-code"><b>${r.brand}</b><small>${r.answer}</small></div><div><strong>${r.role_note}</strong><small>${links[r.link]} · ${r.source_1}</small></div>${done?`<em class="${r.role}">${roles[r.role]}</em>`:''}</div>`).join('')}</div>
        <p class="small">P 为匿名品牌，S 为来源编号。展示的是机构配对表中的备注，未引用平台回答原文。</p>`;
    }
  }
  function syncButtons(key,val){
    all(`[data-${key}]`).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(val))));
  }
  function refreshSurface(animate=false){
    const canvas=$('canvas');
    canvas.setAttribute('aria-label',`${shape==='b'?'B 双峰':'A 仅右峰'}示意，第 ${probe+1} 个测点读数 ${fmt(industrial[shape][probe])}`);
    syncButtons('shape',shape);syncButtons('probe',probe);
    all('.readings strong').forEach((el,i)=>el.textContent=fmt(industrial[shape][i]));
    window.drawSurface(canvas,shape==='b',probe,animate);
  }
  function verdict(ok){
    return `<span class="verdict ${ok?'yes':''}">${icon(ok?'check':'close')}${ok?'通过':'未通过'}</span>`;
  }
  function updateFuture(){
    const step=view==='after'?1:0;
    syncButtons('view',view);
    $('#future').innerHTML=`<span>新组合 · ${step?'加句后':'加句前'}</span>${verdict(geo.nextA[step])}${verdict(geo.nextB[step])}`;
  }

  function setDecision(){
    const t=tasks[index],s=state[index],el=$('#decision');
    if(!s.done){
      el.innerHTML=`<div class="tag">${t.tag}</div><h2 id="question">${t.question.replace('，','，<br>')}</h2>
        <p class="lead">${t.intro}</p>
        <div class="choices" role="radiogroup" aria-labelledby="question">${t.choices.map((label,i)=>`<label><input type="radio" name="choice" value="${i}" ${s.pick===i?'checked':''}><span>${label}</span></label>`).join('')}</div>
        <details id="reason" ${s.reason?'open':''}><summary>${icon('pen')}写下判断依据（选填）</summary>
          <textarea aria-label="判断依据" rows="2" maxlength="800" placeholder="什么证据让你这样判断？" data-field="reason"></textarea></details>
        <div id="warning" role="alert"></div>
        <button class="primary" id="reveal">${index===2?'核对角色':'揭晓反例'} ${icon('arrow')}</button>`;
      $('#reason textarea').value=s.reason;
      el.querySelectorAll('input').forEach(r=>r.onchange=()=>{s.pick=Number(r.value);$('#warning').textContent=''});
      $('#reveal').onclick=()=>{
        if(s.pick===null){$('#warning').textContent='请先选一项，保留你的第一次判断。';$('input[name=choice]').focus();return}
        s.done=true; setPage();
        $('#result').focus({preventScroll:true});
        const target=innerWidth<801?$('#decision'):$('#bench');
        target.scrollIntoView({block:'nearest'});
      };
    }else{
      el.innerHTML=`<div class="tag">${s.pick===t.correct?'判断与证据一致':'重新看看证据'}　/　0${index+1}</div>
        <h2 id="result" tabindex="-1">${t.title}</h2>
        <p class="picked">你的判断　${t.choices[s.pick]}</p>
        <p>${t.why}</p><p class="limit">${t.limit}</p>
        <button class="text-link" id="toProof">${t.verify} ↓</button>
        <div class="actions"><button class="outlined" id="redo">${icon('again')}重做</button>
        <button class="primary" id="next">${t.next} ${icon('arrow')}</button></div>`;
      $('#next').onclick=()=>index===2?records():go(index+1);
      $('#redo').onclick=()=>{
        const used=!!(s.reason||s.review||s.note||s.next);
        if(used&&!confirm('重做会清空本题的选择和笔记。确定重做吗？'))return;
        Object.assign(s,{pick:null,reason:'',done:false,note:'',next:'',review:''});setPage();
        $('#bench').scrollIntoView({block:'nearest'});
      };
      $('#toProof').onclick=()=>$('#proof').scrollIntoView({block:'start'});
    }
  }
  function fixDownloads(container){
    if(portable)return;
    container.querySelectorAll('a[data-file]').forEach(a=>{
      a.href=new URL(a.getAttribute('href'),base).href;
    });
  }
  function setPage(){
    $('#progress').textContent=`${state.filter(s=>s.done).length} / 3`;
    $('#credit').textContent=tasks[index].credit;
    $('#sourceLink').href=tasks[index].src;
    $('#sourceLink').innerHTML=tasks[index].srcLabel+' '+icon('out');
    $('#bench').dataset.current=index;
    setFigure();setDecision();
    $('#proof').hidden=!state[index].done;
    $('#proof').replaceChildren();
    if(state[index].done) [showSums,showContrast,showPairs][index]();
    fixDownloads($('#proof'));
  }
  // Served folders have real links. Runtime state stays in memory, including across Back.
  const pages=window.LAB_EDITIONS;
  const entry=document.body.dataset.edition;
  const base=new URL(entry==='home'?'./':'../',location.href);
  const portable=document.body.hasAttribute('data-portable');
  const fileMode=location.protocol==='file:' || portable;
  const isLocal=fileMode || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const homeTitle='AI 真的变好了吗？——两个可以亲手验证的研究反例';
  const homeSummary='杨凯迪（Cody）的交互研究手记。用两组公开合成反例和一张脱敏配对表，核对点云、改稿和推荐中的判断。';
  const pageHref=i=>new URL(pages[i].slug+'/'+(fileMode?'index.html':''),base).href;
  const routeSlug=()=>{
    if(fileMode)return location.hash.slice(1).split('/')[0]||entry;
    const hit=pages.find(p=>location.pathname.replace(/index\.html$/,'').endsWith('/'+p.slug+'/'));
    return hit?hit.slug:'home';
  };
  let activeEdition=entry;
  function setStudy(study) {
    const canon=$('#study-canonical'), schema=$('#study-schema'), line=$('.study-line');
    if(!study){
      canon?.remove();schema?.remove();line?.remove();
      return;
    }
    if(!canon){
      const link=document.createElement('link');
      link.id='study-canonical';link.rel='canonical';link.href=study.canonical;
      document.head.append(link);
    }
    if(!schema){
      const script=document.createElement('script');
      script.type='application/ld+json';script.id='study-schema';
      script.textContent=JSON.stringify(study.graph);
      document.head.append(script);
    }
    if(!line){
      const label=document.createElement('div');
      label.className='study-line';label.textContent=study.eyebrow;
      $('.intro-copy').prepend(label);
    }
  }
  function showEdition(slug) {
    const n=pages[index],home=slug==='home';
    activeEdition=slug;
    document.body.dataset.edition=slug;
    const heading=home?'AI 真的变好了吗？':n.heading;
    document.title=home?homeTitle:n.title;
    $('meta[name="description"]').content=home?homeSummary:n.summary;
    const punctuation=document.createElement('span');
    punctuation.textContent='？';
    const study=home?null:n.study;
    setStudy(study);
    if(study){
      const at=heading.indexOf('，')+1;
      const first=document.createElement('span');
      first.className='study-first';first.textContent=heading.slice(0,at);
      $('h1').replaceChildren(first,heading.slice(at,-1),punctuation);
    }else $('h1').replaceChildren(heading.slice(0,-1),punctuation);
    $('.subline p').textContent=home?'两个可以亲手验证的研究反例':n.subtitle;
    $('.brand').href=fileMode?(portable?'#home':new URL('index.html',base).href):base.href;
    all('a[data-task]').forEach((link,i)=>{
      link.href=portable?'#'+pages[i].slug:pageHref(i);
      if(i===index)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    const next=(index+1)%pages.length;
    const nextLink=$('[data-next-study]');
    nextLink.href=portable?'#'+pages[next].slug:pageHref(next);
    nextLink.innerHTML='下一项 · '+tasks[next].name+' '+icon('arrow');
    $('#review').innerHTML=n.article;
    if(study){
      const lead=document.createElement('p');
      lead.className='study-result';lead.textContent=study.lead;
      $('#review .note-body').prepend(lead);
    }
    if(!portable){
      $('#template').href=new URL('records/template.md',base).href;
      $('.save-note').href=new URL('records/'+n.slug+'.md',base).href;
    }
    const fileAnchor=fileMode?'#'+slug+'/':'#';
    $('.jump').href=fileAnchor+'review';
    $('.back-bench').href=fileAnchor+'top';
  }
  function readRoute() {
    const slug=routeSlug();
    const i=pages.findIndex(n=>n.slug===slug);
    const current=i>=0?slug:slug==='home'?'home':entry;
    if(activeEdition!==current){
      index=Math.max(0,pages.findIndex(n=>n.slug===current));
      view='after';showEdition(current);setPage();
    }
    if(fileMode && /\/(review|top)$/.test(location.hash)) {
      document.getElementById(location.hash.split('/')[1]).scrollIntoView();
    }
  }
  function go(next){
    const slug=next===-1?'home':pages[next].slug;
    const target=fileMode?'#'+slug:next===-1?base.href:pageHref(next);
    if(new URL(target,location.href).href!==location.href)history.pushState(null,'',target);
    index=Math.max(0,next);view='after';
    showEdition(slug);setPage();
    if(next===-1 || $('.stages').getBoundingClientRect().top<0)window.scrollTo(0,0);
    $('h1').tabIndex=-1;$('h1').focus({preventScroll:true});
  }
  function citation(i){
    const item=pages[i];
    const source=isLocal?tasks[i].src:pageHref(i)+'#review';
    return '杨凯迪（Cody）．'+item.noteTitle+'［'+item.version+'］．'+item.credit+'。'
      +(i===1?'杨凯迪负责产品决策与研究解读。':i===2?'数据来源为深圳市千帆共创科技有限公司。':'')
      +(isLocal?'公开出处　':'批注　')+source+(i===2 && source!==paper?'　机构数据　'+paper:'');
  }
  async function copyNote(){
    const text=citation(index),status=$('.copy-status'),panel=$('.citation-fallback');
    panel.hidden=true;
    try{
      await navigator.clipboard.writeText(text);status.textContent='已复制引用，含研究归属与出处。';
    }catch{
      panel.hidden=false;
      const field=panel.querySelector('textarea');field.value=text;field.select();
      status.textContent='请复制下方选中的引用。';
    }
  }
  addEventListener('popstate',readRoute);
  addEventListener('hashchange',readRoute);
  // Keep the equality test exact even when the published integers exceed 2^53.
  const fraction=s=>s.split('/').map(BigInt);
  const sum=([a,b],[c,d])=>[a*d+b*c,b*d];
  const equal=([a,b],[c,d])=>b>0n&&d>0n&&a*d===c*b;
  function calc(side,i){
    const {mean,delta}=industrial.terms[side][i];
    return sum(fraction(mean),fraction(delta));
  }
  function showSums(){
    const ok=industrial.a.map((x,i)=>
      equal(calc('a',i),fraction(x)) &&
      equal(calc('b',i),fraction(industrial.b[i])) && equal(calc('a',i),calc('b',i)));
    $('#proof').innerHTML=`<div class="tag">公开分项复算</div><h2>会不会只是四舍五入后相同？</h2>
      <p>将两张曲面的区域平均值分别加上已公开的偏差合计。表内保留六位小数，差值用精确分数计算。点击测点查看算式。</p>
      <table><thead><tr><th>测点</th><th>A 仅右峰</th><th>B 双峰</th><th>精确差值</th></tr></thead>
      <tbody>${ok.map((pass,i)=>`<tr><th><button class="text-link" data-point="${i}">0${i+1}</button></th><td>${fmt(industrial.a[i])}</td><td>${fmt(industrial.b[i])}</td><td>${pass?'0':'核对失败'}</td></tr>`).join('')}</tbody></table>
      <div id="formula"></div>
      <h3>另一次复核，为什么只改判 1 个？</h3>
      <p>在另 ${industrial.total} 个合成样例中，我逐一复核了 ${industrial.reviewed} 个待定样例。只有 ${industrial.resolved} 个能排除双峰，另外 ${industrial.ambiguous} 个仍有两种解释。这里引用研究汇总，未复算这批样例，也不把它们当作现场统计。</p>
      ${ext(root+'research/rsi-three-readings/','核对公开单对反例')}`;
    setFormula();
  }
  function setFormula(){
    syncButtons('point',probe);
    $('#formula').innerHTML=`<strong>测点 0${probe+1}　区域平均值 + 偏差合计 = 读数</strong>`+
      ['a','b'].map(side=>{
        const {mean,delta}=industrial.terms[side][probe];
        return `<code>${side.toUpperCase()}　${mean} ${delta.startsWith('-')?'− '+delta.slice(1):'+ '+delta} = ${industrial[side][probe]}</code>`;
      }).join('');
  }
  function showContrast(){
    $('#proof').innerHTML=`<div class="tag">团队离线合成对照</div><h2>把两种解释都保留下来</h2>
    <p>如果只看前四组对照，A 和 B 没有区别。现在把“加同一句话”分别放进两个新组合，检查结果。</p>
    <table><thead><tr><th>引文核验</th><th>旧对照 1–4</th><th>加句前</th><th>加句后</th></tr></thead>
    <tbody>${['a','b'].map(k=>`<tr><th>情形 ${k.toUpperCase()}</th><td>${geo[k].map(v=>v?'✓':'×').join('　')}</td>${geo['next'+k.toUpperCase()].map(v=>`<td>${v?'通过':'未通过'}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p>✓ 为通过，× 为未通过。同一条预测若对两种情形都说“一定能通过”，在 B 上就会出错。说“一定不能通过”，又会错过 A。</p>
    <h3>我为何保留原稿</h3><p>来宾先扫码登记，又经朋友介绍，怎样避免重复登记？改稿后，两份回答都引用了新增的身份核实说明。可那次一起改了三页，无法单独核实这句话的作用。作为千帆 GEO 产品负责人，我保留了原稿，只将这句话列为待验证的改动。上面的 A、B 是团队为解释这个判断构造的合成情形。</p>
    ${ext(tasks[1].src+'#findings','查看团队反例与产品判断')}`;
  }
  function showPairs(){
    $('#proof').innerHTML=`<div class="tag">公开配对表 · 7 份回答 / 10 个匿名品牌</div>
      <h2>把分母换过来，结论有什么不同？</h2>
      <p>机构报告有 36 份回答。这里只使用其中 7 份回答的 21 条“回答 × 品牌”记录。每个格子都从配对表逐条计数。</p>
      <table><thead><tr><th>品牌角色</th>${linkKeys.map(k=>`<th>${links[k]}</th>`).join('')}</tr></thead>
      <tbody>${roleKeys.map(role=>`<tr><th>${roles[role]}</th>${linkKeys.map(key=>`<td>${pairs.filter(r=>r.role===role&&r.link===key).length}</td>`).join('')}</tr>`).join('')}</tbody></table>
      ${seg('filter',{inline:'看正文引用',priority:'看优先推荐',all:'全部记录'},filter)}
      <p id="summary" aria-live="polite"></p><div id="table-list"></div><div class="actions"><a class="text-link" href="data/brand_pairs.csv" download="brand_pairs.csv" data-file="csv">${icon('download')}下载公开配对表</a>${ext(paper,'查看机构报告')}</div>`;
    filterRows();
  }
  function filterRows(){
    syncButtons('filter',filter);
    const subset={inline:dataInline,priority:dataPriority,all:pairs}[filter];
    $('#summary').textContent={inline:`有正文引用的 ${subset.length} 条中，${overlap} 条优先推荐。`,priority:`优先推荐的 ${subset.length} 条中，${overlap} 条有正文引用。`,all:`共 ${pairs.length} 条。同一品牌在不同回答中可承担不同角色。`}[filter];
    $('#table-list').innerHTML=`<table><thead><tr><th>回答 / 品牌</th><th>角色备注</th><th>角色</th><th>对应来源</th></tr></thead>
      <tbody>${subset.map(r=>`<tr><td>${r.answer} / ${r.brand}</td><td>${r.role_note}</td><td>${roles[r.role]}</td><td>${links[r.link]} ${[r.source_1,r.source_2].filter(Boolean).join('、')}</td></tr>`).join('')}</tbody></table>`;
  }

  const dlg=$('#drawer');
  function openDialog(title,body){
    $('#dialogTitle').textContent=title;
    $('#contents').innerHTML=body;
    fixDownloads(dlg);
    dlg.showModal();
    dlg.scrollTop=0;
  }
  function sources(){
    openDialog('研究资料与署名',`<h3>《AI 真的变好了吗？——两个可以亲手验证的研究反例》</h3>
      <p>${pitch}</p>
      <h3>01　工业 RSI · 个人研究</h3>
      <p>我负责工业点云重建的研究路线和算法评价。读者可按公开分项核对一对合成曲面。图形只解释两种候选峰形，不能据图反推出读数。</p>
      ${ext(tasks[0].src,'个人研究手记')}　${ext(root+'research/rsi-three-readings/','公开复算页')}
      <h3>02　GEO-RSI · 千帆 GEO 团队研究</h3>
      <p>团队构造两种离线情形。我负责产品判断与研究解读。“通过”只表示引文通过核验，产品是否被推荐要另行判断。</p>
      ${ext(tasks[1].src,'团队研究解读')}　${ext('https://www.cnblogs.com/team-agent/p/24084033','博客园双案例原文')}
      <h3>03　推荐判读 · 机构署名数据</h3>
      <p>深圳市千帆共创科技有限公司《中文生成式 AI 搜索中的品牌推荐与引用关系研究》。使用公开配对表中的记录，保留匿名编号。角色备注是机构编码，不能当作平台原话。</p>
      ${ext(paper,'机构报告 · DOI 10.5281/zenodo.25471936')}<br><a href="data/brand_pairs.csv" data-file="csv" download="brand_pairs.csv">下载脱敏配对表</a>
      <p class="small">三个练习均可离线完成。只有主动点击外部资料时才会访问对应网站。</p>`);
  }
  function records(){
    openDialog('我的判断记录',`<p class="small">记录只保留在本次页面中，刷新后清空。请在离开前下载 Markdown 文件。请勿填写敏感信息。</p>
      <div class="file-actions"><a href="records/template.md" download="研究判断记录模板.md" data-file="template">${icon('download')}空白模板</a>
      <a href="records/example.md" download="推荐判读示例.md" data-file="example">${icon('download')}填写示例</a></div>
      ${tasks.map((t,i)=>`<section class="entry">
        <h3>0${i+1}　${t.name}<small>${state[i].done?'已核对':'未核对'}</small></h3>
        <strong>${t.question}</strong>
        <p>最初判断　${t.choices[state[i].pick]||'尚未选择'}</p>
        ${state[i].done?`<p>当时的依据　<span id="prior${i}"></span></p><p>证据　${t.evidence}</p>
        <label>复核结论<select data-entry="${i}" data-field="review">${['','保留判断','修正判断','仍待核实'].map(v=>`<option value="${v}">${v||'请选择'}</option>`).join('')}</select></label>
        <label>哪条证据影响了你的判断？<textarea data-entry="${i}" data-field="note" maxlength="1200" rows="2"></textarea></label>
        <label>下一步想补什么证据？<textarea data-entry="${i}" data-field="next" maxlength="800" rows="2"></textarea></label>`:
        `<button class="text-link" data-goto="${i}">去做这道题 ${icon('arrow')}</button>`}
      </section>`).join('')}
      <div class="sticky"><button class="primary" id="export">${icon('download')}下载我的记录</button></div>`);
    state.forEach((s,i)=>{if(s.done)$('#prior'+i).textContent=s.reason||'未填写'});
    all('[data-entry]').forEach(el=>el.value=state[el.dataset.entry][el.dataset.field]);
    $('#export').onclick=()=>download('我的研究判断记录.md',report());
  }
  // A note remains plain text when the exported record is rendered as Markdown.
  const note=value=>value.trim()?value.replace(/\r?\n/g,'\n').split('\n').map(line=>'    '+line).join('\n'):'（未填写）';
  function report(){
    return ['# 研究判断记录', '《AI 真的变好了吗？——两个可以亲手验证的研究反例》',
      '项目署名　'+pitch,'记录日期　'+new Date().toLocaleDateString('zh-CN')+'　　记录人　____________',
      ...tasks.map((t,i)=>{
        const s=state[i];
        const lines=[`## 0${i+1}　${t.name} · ${s.done?'已核对':'未核对'}`,t.question,
          '批注　'+citation(i),
          '公开资料　'+t.src,'取材　'+t.lookup,'归属　'+t.credit,
          '最初判断　'+(t.choices[s.pick]||'尚未选择'),'当时的依据',note(s.reason)];
        if(s.done)lines.push('看到的证据　'+t.evidence,'解释　'+t.why,'边界　'+t.limit,
          '复核结论　'+(s.review||'未选择'),'判断理由',note(s.note),'下一步',note(s.next));
        return lines.join('\n\n');
      })].join('\n\n')+'\n';
  }
  function download(name,text){
    const csv=name.endsWith('.csv');
    const url=URL.createObjectURL(new Blob([csv?'\ufeff':'',text],{type:csv?'text/csv;charset=utf-8':'text/markdown;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=name;
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('#template').dataset.file='template';
  document.addEventListener('click',e=>{
    const el=e.target.closest('button, a');if(!el)return;
    const d=el.dataset;
    if(el.matches('[data-task],[data-next-study],.brand')){
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();
      go(d.task!==undefined?Number(d.task):el.matches('.brand')?-1:(index+1)%pages.length);
      return;
    }
    if(el.matches('[data-copy]'))copyNote();
    if(fileMode && el.matches('.jump,.back-bench')){
      e.preventDefault();history.pushState(null,'',el.href);readRoute();
      if(el.matches('.jump'))$('#review').focus({preventScroll:true});
    }
    if(d.goto!==undefined){dlg.close();go(Number(d.goto))}
    if(d.shape){shape=d.shape;refreshSurface(true)}
    if(d.probe!==undefined||d.point!==undefined){
      probe=Number(d.probe??d.point);refreshSurface();if(state[0].done)setFormula();
    }
    if(d.view){view=d.view;updateFuture()}
    if(d.filter){filter=d.filter;filterRows()}
    if(d.file && window.LAB_FILES?.[d.file]){
      e.preventDefault();download(el.download,window.LAB_FILES[d.file]);
    }
  });
  document.addEventListener('input',e=>{
    const d=e.target.dataset;
    if(d.field)state[d.entry??index][d.field]=e.target.value;
  });
  $('#showSources').onclick=sources;
  $('#showRecord').onclick=records;
  $('#closeDialog').onclick=()=>dlg.close();
  index=Math.max(0,pages.findIndex(n=>n.slug===entry));
  showEdition(entry);setPage();readRoute();
})();
