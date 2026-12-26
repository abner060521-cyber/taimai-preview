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
  // Match the CSS stage even as the mobile browser controls expand or collapse.
  const viewport=document.createElement('span');
  viewport.className='film-measure';
  viewport.setAttribute('aria-hidden','true');
  reel.append(viewport);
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
    const center=mid+(stick&&innerWidth<=830?rig.offsetHeight*.43:0);
    const data=sections.map(el=>({el,r:el.getBoundingClientRect()}));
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
      const key=reading?'reading:'+incoming:incoming-exit;
      if(previous.get(el)===key)continue;
      previous.set(el,key);
      if(reading){
        // Never composite or fade a whole scrolling product or logo list.
        set(el,{drift:'0px',scale:1,round:'0px',exposure:1,rise:incoming*22+'px',light:1,lens:1});
        continue;
      }
      const amount=Math.max(incoming,exit);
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
  $('#language').addEventListener('change',()=>{
    const center=innerHeight*.55;
    const el=sections.find(s=>{const b=s.getBoundingClientRect();return b.top<=center&&b.bottom>center});
    if(el)anchor={el,position:(center-el.getBoundingClientRect().top)/el.offsetHeight,center};
  },true);
  document.addEventListener('translated',()=>{
    if(anchor&&scrollY>0){
      const {el,position,center}=anchor;
      scrollBy({top:el.getBoundingClientRect().top+el.offsetHeight*position-center,behavior:'instant'});
    }
    anchor=null;schedule();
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
  window.addEventListener('resize',schedule);
  window.addEventListener('pageshow',schedule);
  const resize=new ResizeObserver(schedule);
  resize.observe($('main'));
  resize.observe(viewport);
  reduce.addEventListener('change',schedule);
  draw();
})();
