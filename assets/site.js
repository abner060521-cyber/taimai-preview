(()=>{
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const {dict,catalog}=window.Taimai;
  let lang='en';
  const t=k=>dict[lang][k]??dict.en[k]??'';
  const storage={
    get(key,fallback){try{return JSON.parse(sessionStorage.getItem('taimai-preview:tm:'+key))??fallback}catch{return fallback}},
    set(key,value){try{sessionStorage.setItem('taimai-preview:tm:'+key,JSON.stringify(value));return true}catch{return false}}
  };
  const viewer=$('#viewer'), panel=$('.viewer-body');
  function show(...nodes){
    panel.replaceChildren(...nodes);
    viewer.setAttribute('aria-label',$('h2',panel)?.textContent||$('p',panel)?.textContent||t('view'));
    if(!viewer.open)viewer.showModal();
  }
  function node(tag,txt,cls){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(txt!=null)el.textContent=txt;
    return el;
  }
  Object.assign(window.Taimai,{$,$$,t,storage,show,node});
  function setLang(code,save=true){
    document.dispatchEvent(new Event('beforetranslate'));
    lang=Object.hasOwn(dict,code)?code:'en';
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==='ar'?'rtl':'ltr';
    document.body.classList.toggle('rtl',lang==='ar');
    $$('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
    $$('[data-label]').forEach(el=>el.setAttribute('aria-label',t(el.dataset.label)));
    $$('img[data-alt]').forEach(el=>el.alt=t(el.dataset.alt));
    $$('.zoom').forEach(button=>{
      const alt=$('img',button).alt;
      const group=button.closest('.product-gallery,.album');
      const n=group?' '+($$('.zoom',group).indexOf(button)+1):'';
      button.setAttribute('aria-label',t('zoom')+' · '+alt+n);
    });
    $('#language').value=lang;
    if(lang!=='en'||save||document.title!==initialTitle)document.title=t(document.body.dataset.title)+' | BECASSO';
    if(save)try{localStorage.setItem('taimai-preview:site-lang',lang)}catch{}
    document.dispatchEvent(new Event('translated'));
  }
  const initialTitle=document.title;
  let saved='en';
  try{saved=localStorage.getItem('taimai-preview:site-lang')||saved}catch{}
  setLang(saved,false);
  $('#language').addEventListener('change',e=>{setLang(e.target.value);window.becassoTranslate?.(lang)});
  window.addEventListener('pageshow',e=>{if(e.persisted){menu(false);try{setLang(localStorage.getItem('taimai-preview:site-lang'),false)}catch{}}});
  const toggle=$('.menu-toggle'),nav=$('.navlinks');
  const categories=$('.expand-cats');
  const page=document.body.dataset.page;
  const group=['about','partners'].includes(page)?'anniversary':page;
  const link=$$('a',nav).find(a=>a.href.endsWith('/'+group+'.html'));
  if(link)link.setAttribute('aria-current',group===page&& !location.pathname.includes('/products/')?'page':'location');
  window.addEventListener('storage',e=>{
    if(e.key==='taimai-preview:site-lang'&&e.newValue!==lang)setLang(e.newValue||'en',false);
  });
  function expand(open){
    categories.setAttribute('aria-expanded',String(open));
    categories.textContent=open?'−':'＋';
  }
  categories.onclick=()=>expand(categories.getAttribute('aria-expanded')!=='true');
  function menu(open){
    if(!open)expand(false);
    nav.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.textContent=open?'×':'☰';
  }
  toggle.onclick=()=>menu(!nav.classList.contains('open'));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);toggle.focus()}
  });
  document.addEventListener('click',e=>{
    if(!toggle.contains(e.target)&&(!nav.contains(e.target)||e.target.closest('a')))menu(false);
    if(e.target===viewer||e.target.closest('[data-close]'))viewer.close();
    const zoom=e.target.closest('.zoom');
    if(zoom){
      const source=$('img',zoom);
      const copy=source.cloneNode();copy.loading='eager';
      const group=zoom.closest('.product-gallery,.minis,.album')||zoom;
      const list=$$('.zoom img',group);
      let index=list.indexOf(source);
      const caption=node('p',source.alt);
      const controls=node('div',null,'viewer-controls');
      const album=group.classList.contains('album');
      const position=node('span',null,'album-position');
      if(album){
        position.dir='ltr';
        caption.setAttribute('aria-live','polite');
        position.textContent=(index+1)+' / '+list.length;
        controls.dir='ltr';
      }
      for(const n of [-1,1]){
        const b=node('button',n===1?'→':'←','btn');
        b.setAttribute('aria-label',t(n===1?'next':'prev'));
        b.onclick=()=>{
          index=(index+n+list.length)%list.length;
          copy.src=list[index].src;copy.alt=caption.textContent=list[index].alt;
          if(album){
            position.textContent=(index+1)+' / '+list.length;
            viewer.setAttribute('aria-label',copy.alt);
          }
        };
        controls.append(b);
        if(album&&n===-1)controls.append(position);
      }
      if(album){
        const navigate=e=>{
          if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
          e.preventDefault();
          (e.key==='ArrowLeft'?controls.firstElementChild:controls.lastElementChild).click();
        };
        viewer.addEventListener('keydown',navigate);
        viewer.addEventListener('close',()=>viewer.removeEventListener('keydown',navigate),{once:true});
      }
      show(copy,caption,...(list.length>1?[controls]:[]));
    }
  });
  const reveal=$$('.reveal');
  if('IntersectionObserver' in window){
    const io=new IntersectionObserver(list=>list.forEach(item=>{
      if(item.isIntersecting){item.target.classList.add('visible');io.unobserve(item.target)}
    }));
    reveal.forEach(el=>io.observe(el));
  }else reveal.forEach(el=>el.classList.add('visible'));
  if((location.hostname==='abner060521-cyber.github.io'&&location.pathname.startsWith('/taimai-preview/'))||location.protocol==='file:'||['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
    for(const img of $$('[data-local]')){
      img.hidden=false;
      img.addEventListener('load',()=>img.classList.add('loaded'));
      img.addEventListener('error',()=>img.hidden=true);
      img.src=img.dataset.local;
    }
    
  }
})();

// Each visit owns its parent. A bookmark or a new tab uses the section default.
(()=>{
  const {$,node,t,storage}=Taimai;
  const page=document.body.dataset.page;
  const base=new URL('./',document.currentScript.src);
  const url=path=>new URL('../'+path,base).href;
  const pending=storage.get('nextParent',null);
  storage.set('nextParent',null);
  const merge=patch=>history.replaceState({...history.state,...patch},'');
  if(pending?.to===location.href && pending.until>Date.now() &&
     !history.state?.parentPage && performance.getEntriesByType('navigation')[0]?.type==='navigate'){
    merge({parentPage:pending.from});
  }
  const story=page==='anniversary', directory=page==='partners';
  const product=page==='products'&&location.pathname.includes('/products/');
  const brand=()=>directory&&!!new URLSearchParams(location.search).get('brand');
  const label=()=>page==='index'?'nav_home':story?'backStory':brand()?'backBrand':directory?'brandWall':
    product?'backProduct':page==='products'?'nav_products':page==='about'?'meet':document.body.dataset.title;
  const fallback=()=>{
    if(brand())return ['partners.html','brandWall'];
    if(directory)return ['anniversary.html#together','backStory'];
    if(product)return ['products.html','nav_products'];
    return ['index.html','nav_home'];
  };
  const link=node('a',null,'return-link');
  const arrow=node('span','←','back-arrow');
  arrow.setAttribute('aria-hidden','true');
  const name=node('span',null,'back-name');
  link.append(arrow,name);
  let bar;
  if(story){
    $('.reel').prepend(link);
  }else{
    bar=node('div',null,'parent-bar');
    const inner=node('div',null,'container');
    inner.append(link);bar.append(inner);
    $('.header').after(bar);
  }
  // A category or form anchor creates a same-document entry with no state.
  const parentPage=history.state?.parentPage;
  const current=()=>history.state?.wall?null:(history.state?.parentPage||parentPage);
  function update(){
    const source=current();
    const [path,key]=fallback();
    const jump=story&&history.state?.jump;
    const title=t(jump?'previousSection':source?.label||key);
    name.textContent=story?t('goBack'):t('goBack')+' · '+title;
    link.href=jump?.href||source?.href||url(path);
    link.setAttribute('aria-label',t('goBack')+' · '+title);
    link.title=link.getAttribute('aria-label');
    if(bar){
      bar.hidden=!(directory||product||page==='about'||source);
      document.body.classList.toggle('with-parent',!bar.hidden);
    }
  }
  const plain=e=>!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&!e.metaKey;
  link.onclick=e=>{
    if(!plain(e))return;
    if(history.state?.wall||story&&history.state?.jump){
      e.preventDefault();history.back();return;
    }
    const parent=current();
    if(!parent)return;
    // Skip hash-only entries inside the child, never arbitrary external history.
    const nav=window.navigation;
    const entry=parent.key&&nav?.entries().find(item=>item.key===parent.key);
    if(entry&&entry.index<nav.currentEntry.index){
      e.preventDefault();history.go(entry.index-nav.currentEntry.index);
    }else if(!parent.key&&parent.landing===location.href){
      e.preventDefault();history.back();
    }
  };
  function remember(){
    merge({resume:story&&Taimai.filmPosition?Taimai.filmPosition():{y:scrollY}});
  }
  function restore(){
    const pos=history.state?.resume;
    if(!pos||history.state?.wall)return;
    if(story&&Taimai.restoreFilm)Taimai.restoreFilm(pos);
    else scrollTo({top:pos.y,behavior:'instant'});
    merge({resume:null});
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||!plain(e)||a===link||a.target||a.hasAttribute('download'))return;
    if(story&&a.closest('main')&&a.getAttribute('href')?.startsWith('#')){
      const section=document.getElementById(a.hash.slice(1));
      if(section){e.preventDefault();jumpTo(section)}
      return;
    }
    const destination=a.pathname.split('/').pop();
    const storyLink=destination==='anniversary.html';
    if(story&&storyLink&&a.closest('header,footer')){
      e.preventDefault();
      jumpTo($('#opening'),a.href);
      return;
    }
    if(!a.href.startsWith(url(''))||!destination.endsWith('.html')||page==='404')return;
    if(a.pathname===location.pathname&&a.search===location.search)return;
    const fromStory=story&&destination!=='index.html';
    if(!storyLink&&!fromStory&&!a.closest('main,dialog'))return;
    if(page==='index'&&!storyLink&&destination!=='partners.html')return;
    remember();
    storage.set('nextParent',{to:a.href,until:Date.now()+30000,from:{
      href:location.href,label:label(),key:window.navigation?.currentEntry?.key,landing:a.href
    }});
  });
  function jumpTo(section,destination){
    const target=section.getBoundingClientRect().top;
    const distance=Math.abs(target-$('.reel').getBoundingClientRect().bottom);
    if(distance<2)return;
    remember();
    const jump={href:location.href};
    history.pushState({parentPage:current(),jump},'',destination||'#'+section.id);
    // A distant chapter link must not play every intervening animation.
    const near=distance<=innerHeight*1.2;
    const smooth=near&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    section.scrollIntoView({block:'start',behavior:smooth?'smooth':'instant'});
    update();
  }
  Taimai.jumpTo=jumpTo;
  Taimai.updateReturn=update;
  window.addEventListener('popstate',()=>{
    if(current()&&!history.state?.parentPage)merge({parentPage:current()});
    update();
    if(story)requestAnimationFrame(restore);
  });
  window.addEventListener('pageshow',e=>{
    update();
    if(e.persisted||performance.getEntriesByType('navigation')[0]?.type==='back_forward'){
      requestAnimationFrame(restore);
    }
  });
  document.addEventListener('translated',update);
  update();
})();
