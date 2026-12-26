(()=>{
  const {$,$$,t,node,dict}=Taimai;
  const directory=$('#directory'),wall=$('.brand-grid'),story=$('#brand-story');
  const items=$$('[data-type]'), cards=$$('.brand-card'), buttons=$$('[data-kind]'), query=$('#find');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let group=history.state?.group||'partner',active=null,visible=[];
  query.value=history.state?.term||'';
  const observe=new IntersectionObserver(entries=>{
    const incoming=entries.filter(e=>e.isIntersecting);
    incoming.sort((a,b)=>items.indexOf(a.target)-items.indexOf(b.target)).forEach(({target},i)=>{
      observe.unobserve(target);
      if(!reduce.matches)target.animate([
        {opacity:0,transform:'translateY(24px) scale(.92)'},
        {opacity:1,transform:'none'}
      ],{duration:530,delay:Math.min(9,i)*85,easing:'cubic-bezier(.16,.8,.24,1)',fill:'backwards'});
    });
  });
  // Centre, shoulders, alternating rows of three and two, then close the point.
  function layout(replay){
    const logos=visible.filter(el=>el.dataset.type==='partner');
    wall.hidden=!logos.length;
    $('.other-group').hidden=!items.some(x=>x.dataset.type!=='partner'&&!x.hidden);
    const pattern=logos.length===49?[1,2,...Array(9).fill([3,2]).flat(),1]:[];
    const positions={1:[3],2:[2,4],3:[1,3,5]};
    let i=0,row=0;
    while(i<logos.length){
      const count=pattern[row]||Math.min(logos.length-i,row%2?2:3);
      for(const col of positions[count]){
        const el=logos[i++];
        el.style.gridColumn=col;
        el.style.gridRow=(row+1)+' / span 2';
        if(replay)observe.observe(el);
      }
      row++;
    }
  }
  function filter(replay=true){
    const term=query.value.trim().toLowerCase();
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(group===b.dataset.kind)));
    visible=[];
    let count=0;
    for(const el of items){
      const type=el.dataset.type;
      const text=[el.dataset.search,el.textContent,...Object.values(dict).map(d=>d[type])].join(' ');
      el.hidden=!(group==='all'||type===group)||!text.toLowerCase().includes(term);
      if(!el.hidden&&el.matches('a')){visible.push(el);count++}
    }
    $('.result').textContent=group==='client'?t('client'):count?t(group)+' · '+count:t('emptyBrand');
    layout(replay);
    if(!active)history.replaceState({...history.state,term:query.value,group},'');
  }
  function makeLink(href,label,cls){
    const a=node('a',label,cls);
    a.href=href;
    return a;
  }
  function detail(card){
    active=card;
    const {type,profile,product,color}=card.dataset;
    const heading=$('b',card).textContent;
    document.title=heading+' | '+t('partners')+' · BECASSO';
    story.style.setProperty('--brand',color);
    const inner=node('div',null,'container');
    const layout=node('div',null,'profile-layout');
    const badge=node('div',null,'insignia');
    const logo=$('.mark',card).cloneNode(true);
    const image=$('img',logo);
    if(image?.getAttribute('src')){image.loading='eager';image.hidden=false}
    if($('b',logo))$('b',logo).remove();
    badge.append(logo);
    const copy=node('div',null,'profile-copy');
    const h=node('h1',heading);h.tabIndex=-1;
    copy.append(node('div',t(type),'kicker'),h);
    if(profile||card.dataset.visual){
      copy.append(node('h2',t(profile?'profile':'logo'),'bio-label'));
      const key=card.dataset.visual||(type==='own'?profile:'bio_'+card.id.slice(6));
      copy.append(node('p',t(key)));
    }
    if(product){
      const facts=node('dl');
      facts.append(node('dt',t('brandProducts')),node('dd',t(product)));
      copy.append(facts);
    }
    const actions=node('div',null,'hero-actions');
    actions.append(makeLink('products.html',t('view_all')+' ↗','btn'),makeLink('contact.html',t('talk'),'plain'));
    copy.append(actions);
    layout.append(badge,copy);
    if(history.state?.parentPage?.label==='backStory'){
      inner.append(makeLink('partners.html',t('storyDirectory')+' ↗','plain'));
    }
    inner.append(layout);
    const peers=cards.filter(c=>c.dataset.type===type);
    if(peers.length>1){
      const strip=node('div',null,'brand-step');
      for(const dir of [-1,1]){
        const next=peers[(peers.indexOf(card)+dir+peers.length)%peers.length];
        const a=makeLink(next.href,dir<0?'←　'+t('previousBrand'):t('nextBrand')+'　→');
        a.onclick=e=>navigate(e,next,true);
        strip.append(a);
      }
      inner.append(strip);
    }
    story.replaceChildren(inner);directory.hidden=true;story.hidden=false;
  }
  function navigate(e,card,replace=false){
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(replace)history.replaceState(history.state,'',card.href);
    else{
      history.replaceState({...history.state,group,term:query.value,y:scrollY,focus:card.id},'');
      history.pushState({wall:true},'',card.href);
    }
    route(true);Taimai.updateReturn();
  }
  function route(move){
    const id=new URLSearchParams(location.search).get('brand');
    const card=cards.find(c=>c.id==='brand-'+id);
    if(card){
      detail(card);
      if(move){
        scrollTo({top:0,behavior:'instant'});
        $('h1',story).focus({preventScroll:true});
      }
    }else{
      active=null;
      document.title=t('partners')+' | BECASSO';
      story.hidden=true;directory.hidden=false;
      const state=history.state||{};
      group=state.group||'partner';query.value=state.term||'';
      filter(!state.focus);
      if(move){
        scrollTo({top:state.y||0,behavior:'instant'});
        items.find(c=>c.id===state.focus)?.focus({preventScroll:true});
      }
    }
  }
  for(const card of cards)card.onclick=e=>navigate(e,card);
  for(const b of buttons)b.onclick=()=>{group=b.dataset.kind;filter()};
  query.oninput=()=>filter();
  $('#clear').onclick=()=>{group='partner';query.value='';filter();query.focus()};
  document.addEventListener('translated',()=>active?detail(active):filter(false));
  window.addEventListener('popstate',()=>route(true));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active&&!$('.navlinks.open'))$('.return-link').click()});
  route(false);
})();
