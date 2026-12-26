(()=>{
  const {$,$$,t}=Taimai;
  const reel=$('.reel'), frames=$$('.frame'), steps=$$('.instructions article');
  const sections=[...frames.slice(0,-2),...steps,...frames.slice(-2)];
  const chapters=$$('.reel div a');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const rig=$('.rig'),pair=$('.pair'),input=$('input',pair);
  const limit=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{const x=limit(v);return x*x*(3-2*x)};
  const set=(el,properties)=>{for(const [name,value] of Object.entries(properties))el.style.setProperty('--'+name,value)};
  const header=$('.header'), yearSelect=$('#year'), counter=$('.counter');
  const drawing=$('svg',rig),draft=$('.draft',rig),plate=$('.plate',rig),rim=$('.rim',rig);
  const scan=$('#scan rect',rig),testLine=$('.test-line',rig);
  // Mobile browser toolbars can resize even svh in embedded web views.
  // Size the entire story with the same unit for the duration of a gesture.
  const engineering=$('.engineering'), products=$$('.editions article');
  const viewport=document.createElement('span');
  viewport.className='film-measure';
  viewport.setAttribute('aria-hidden','true');
  reel.append(viewport);
  const mobile=()=>innerWidth<=830||matchMedia('(pointer:coarse)').matches;
  const saved=history.state?.resume;
  let width=innerWidth, heightPx=innerHeight;
  const transient=h=>Math.abs(innerHeight-h)<=Math.max(180,h*.28);
  if(mobile()&&saved?.width===width&&transient(saved.heightPx))heightPx=saved.heightPx;
  function sizeStory(){
    document.body.style.setProperty('--film-vh',heightPx/100+'px');
    engineering.classList.toggle('compact',heightPx<=560||reduce.matches);
  }
  sizeStory();
  const measure=()=>sections.map(el=>({el,r:el.getBoundingClientRect()}));
  let lastPosition;
  function position(data=measure()){
    const base={y:scrollY,width,heightPx};
    if(scrollY<=0)return base;
    const bar=header.offsetHeight+reel.offsetHeight;
    const mid=bar+(heightPx-bar)*.5;
    const snap=data.find(({r})=>Math.abs(r.top-bar)<2);
    let part=snap||data.find(({r})=>r.top<=mid&&r.bottom>mid);
    if(!part){
      // The mobile diagram precedes the first instruction in normal flow.
      const e=engineering.getBoundingClientRect();
      if(e.top<=mid&&e.bottom>mid)part={el:engineering,r:e};
      else return {...base,end:document.documentElement.scrollHeight-scrollY};
    }
    const {el,r}=part;
    let target=r,index=-1;
    if(!snap&&el.id==='collection'&&width<=830){
      index=products.findIndex(item=>{
        const box=item.getBoundingClientRect();
        return box.top<=mid+20&&box.bottom>mid-20;
      });
      if(index!==-1)target=products[index].getBoundingClientRect();
    }
    return {...base,id:el.id||'engineering',index,offset:target.top,
      fraction:(mid-target.top)/target.height,snap:!!snap};
  }
  function restore(pos){
    if(!pos)return;
    const el=pos.index>=0&&innerWidth<=830?products[pos.index]:
      pos.id==='engineering'?engineering:document.getElementById(pos.id);
    let y=pos.y;
    if(el){
      const bar=header.offsetHeight+reel.offsetHeight;
      const rect=el.getBoundingClientRect();
      const mid=bar+(heightPx-bar)*.5;
      const rotated=pos.width!==width||pos.heightPx!==heightPx;
      const offset=pos.snap?bar:rotated?mid-rect.height*limit(pos.fraction):pos.offset;
      y=scrollY+rect.top-offset;
    }else if(pos.end!=null)y=document.documentElement.scrollHeight-pos.end;
    scrollTo({top:y,behavior:'instant'});
    schedule();
  }
  Taimai.filmPosition=position;
  Taimai.restoreFilm=restore;
  function resizeStory(){
    // No scroll writes on toolbar changes. Rotation and true resizes reflow
    // around the section that was visible before the viewport changed.
    if(innerWidth===width&&(innerHeight===heightPx||mobile()&&transient(heightPx)))return;
    const pos=lastPosition;
    width=innerWidth;heightPx=innerHeight;
    sizeStory();
    restore(pos);
    schedule();
  }
  // Change the metal gradients directly. SVG group filters can lose their
  // rendered surface on WebKit as the sticky drawing crosses its boundary.
  const rgb=hex=>hex.slice(1).match(/../g).map(pair=>parseInt(pair,16));
  const stops=$$('stop[data-finish]',drawing).map(stop=>({
    stop,from:rgb(stop.getAttribute('stop-color')),to:rgb(stop.dataset.finish)
  }));
  let lastCoat=0;
  function applyCoat(amount){
    if(amount===lastCoat)return;
    lastCoat=amount;
    for(const {stop,from,to} of stops){
      const color=from.map((v,i)=>Math.round(v+(to[i]-v)*amount));
      stop.style.stopColor='rgb('+color.join(',')+')';
    }
  }
  const previous=new WeakMap();
  let queued=false,lastPhase=-1,lastChapter=-1;
  function drawTray(x){
    // The finished tray stays still once it leaves the sticky part of the story.
    if(x===lastPhase)return;
    lastPhase=x;
    const press=ease(x-.6),coat=ease(x-2.65),check=ease(x-3.4);
    set(rig,{tilt:Math.sin(x*.64)*33+'deg',spin:Math.sin(x*1.24)*-9+'deg'});
    draft.style.opacity=1-press;
    plate.style.opacity=ease(x-.36);
    const width=String(Math.round(600*press));
    if(scan.getAttribute('width')!==width)scan.setAttribute('width',width);
    rim.style.opacity=ease(x-1.62);
    applyCoat(coat);
    testLine.style.opacity=check===1?0:Math.sin(Math.PI*check);
    if(check>0&&check<1)testLine.setAttribute('transform','translate('+600*check+' 0)');
  }
  function draw(){
    queued=false;
    // Group layout reads before style writes. Only the visible scenes change.
    const start=header.offsetHeight+reel.offsetHeight;
    const height=Math.max(1,viewport.offsetHeight||innerHeight-start);
    const bottom=start+height,mid=start+height*.5;
    const stick=getComputedStyle(rig).position==='sticky';
    const narrow=innerWidth<=830;
    const center=mid+(stick&&narrow?rig.offsetHeight*.43:0);
    const data=measure();
    if(innerWidth===width)lastPosition=position(data);
    const total=data.at(-1).r.bottom-data[0].r.top-height;
    let active=0,phase=0;
    for(const [i,{el,r}] of data.entries()){
      const step=el.tagName==='ARTICLE',focus=step?center:mid;
      if(r.top<=focus)active=i;
      if(step)phase+=limit((focus-r.top)/r.height);
      if(reduce.matches||(step&&!stick)){
        if(previous.delete(el))el.removeAttribute('style');
        continue;
      }
      if(r.bottom<start-height*.4||r.top>bottom+height*.4)continue;
      if(step){
        const voice=ease((Math.abs(r.top+r.height/2-center)/r.height-.18)*1.18);
        if(previous.get(el)!==voice){
          previous.set(el,voice);
          set(el,{light:1-voice*.72});
        }
        continue;
      }
      // Enter by the top edge and leave by the bottom edge. A multi-screen
      // chapter has a fully visible plateau, in either direction.
      const incoming=ease((r.top-start)/height);
      const exit=ease((bottom-r.bottom)/height);
      const reading=el.id==='collection'||el.id==='together'||r.height>height*1.1;
      const key=reading?'reading:'+incoming:narrow?'mobile:'+(incoming-exit):incoming-exit;
      if(previous.get(el)===key)continue;
      previous.set(el,key);
      if(reading){
        // Never composite or fade a whole scrolling product or logo list.
        set(el,{drift:'0px',scale:1,round:'0px',exposure:1,rise:incoming*22+'px',light:1,lens:1});
        continue;
      }
      const amount=Math.max(incoming,exit);
      if(narrow){
        // Keep text readable even if the compositor outruns a JS frame.
        set(el,{rise:(incoming*27-exit*14)+'px',light:1-amount*.32});
        continue;
      }
      set(el,{
        drift:Math.round(Math.min(height*.31,Math.max(0,bottom-r.bottom)*.31))+'px',
        scale:1-incoming*.107-exit*.047,round:amount*34+'px',exposure:1-exit*.54-incoming*.25,
        rise:(incoming*54-exit*34)+'px',light:1-ease((amount-.16)*1.1)*.89,
        lens:1+incoming*.105+exit*((el.id==='opening'||el.id==='making') ? .36 : .07)
      });
    }
    const current=data[active].el;
    const year=current.id.match(/^y(\d+)$/)?.[1]||(active?'2026':'2006');
    const chapter=current.id==='y2026'?1:current.id==='together'?2:current.id==='making'||steps.includes(current)?3:active>=sections.length-2?4:0;
    if(lastChapter!==chapter){
      chapters[lastChapter]?.removeAttribute('aria-current');
      chapters[chapter].setAttribute('aria-current','location');
      lastChapter=chapter;
    }
    if(yearSelect.value!==year&&document.activeElement!==yearSelect)yearSelect.value=year;
    set(reel,{progress:limit((start-data[0].r.top)/total)});
    const value=reduce.matches?'20':String(Math.round(20*ease((bottom-data[10].r.top)/height*1.32)));
    if(counter.textContent!==value)counter.textContent=value;
    drawTray(reduce.matches||!stick?4.8:phase);
  }
  function schedule(){
    if(!queued){queued=true;requestAnimationFrame(draw)}
  }
  $('#year').onchange=e=>{
    const value=e.target.value;
    e.target.blur();
    Taimai.jumpTo($('#y'+value));
  };
  $('#year').onblur=schedule;
  let anchor;
  document.addEventListener('beforetranslate',()=>{anchor=position()});
  document.addEventListener('translated',()=>{
    restore(anchor);
    anchor=null;
    schedule();
  });
  input.oninput=()=>{set(pair,{part:input.value+'%'});input.setAttribute('aria-valuetext','2006 · '+input.value+'% / 2023 · '+(100-input.value)+'%')};
  input.oninput();
  $('#share').onclick=async e=>{
    const button=e.currentTarget;
    const url=location.href.split('#')[0];
    try{await navigator.clipboard.writeText(url);button.textContent=t('copied');setTimeout(()=>button.textContent=t('copy'),2200)}
    catch{prompt(t('copy'),url)}
  };
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',resizeStory);
  window.addEventListener('pageshow',schedule);
  const resize=new ResizeObserver(schedule);
  resize.observe($('main'));
  resize.observe(viewport);
  reduce.addEventListener('change',()=>{sizeStory();restore(lastPosition);schedule()});
  draw();
})();
