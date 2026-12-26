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
  let queued=false;
  // Each frame follows its actual position, including on reverse scroll and after a resize.
  function draw(){
    queued=false;
    const start=$('.header').offsetHeight+reel.offsetHeight;
    const height=innerHeight-start, mid=start+height*.5;
    const data=sections.map(el=>({el,r:el.getBoundingClientRect()}));
    const stick= getComputedStyle(rig).position==='sticky';
    const center=mid+(stick&&innerWidth<=830?rig.offsetHeight*.43:0);
    const total=data.at(-1).r.bottom-data[0].r.top-height;
    let active=0,phase=0;
    for(const [i,{el,r}] of data.entries()){
      const step=el.tagName==='ARTICLE',focus=step?center:mid;
      if(r.top<=focus)active=i;
      if(step)phase+=limit((focus-r.top)/r.height);
      if(!reduce.matches&&(r.bottom<-height||r.top>innerHeight+height))continue;
      if(reduce.matches){el.removeAttribute('style');continue}
      const incoming=ease((r.top-start)/height);
      const exit=ease((start-r.top+r.height-height)/height);
      const amount=Math.max(incoming,exit);
      const voice=step&&!stick?0:step?ease((Math.abs((r.top+r.height/2)-center)/r.height-.18)*1.18):ease((amount-.16)*1.1);
      set(el,{
        drift:Math.round(Math.min(height*.31,Math.max(0,start-r.bottom+height)*.31))+'px',
        scale:1-incoming*.107-exit*.047,round:amount*34+'px',exposure:1-exit*.54-incoming*.25,
        rise:(incoming*54-exit*34)+'px',light:1-voice*.89,
        lens:1+incoming*.105+exit*((el.id==='opening'||el.id==='making') ? .36 : .07)
      });
    }
    const current=data[active].el;
    const year=current.id.match(/^y(\d+)$/)?.[1]||(active?'2026':'2006');
    const chapter=current.id==='y2026'?1:current.id==='together'?2:current.id==='making'||steps.includes(current)?3:active>=sections.length-2?4:0;
    for(const [i,a] of chapters.entries()){
      if(i===chapter)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    }
    const out=$('#year');
    if(out.value!==year && document.activeElement!==out)out.value=year;
    set(reel,{progress:100*limit((start-data[0].r.top)/total)+'%'});
    const counter=$('.counter');
    const value=reduce.matches?'20':String(Math.round(20*ease((innerHeight-data[10].r.top)/height*1.32)));
    if(counter.textContent!==value)counter.textContent=value;
    const x=reduce.matches||!stick?4.8:phase;
    // Blueprint, press, reinforcing edge, finish and inspection of the same tray.
    const press=ease(x-.6), coat=ease(x-2.65);
    set(rig,{tilt:Math.sin(x*.64)*33+'deg',spin:Math.sin(x*1.24)*-9+'deg'});
    $('.draft').style.opacity=1-press;
    $('.plate').style.opacity=ease(x-.36);
    $('#scan rect').setAttribute('width',600*press);
    $('.rim').style.opacity=ease(x-1.62);
    $('.rig svg').style.color='#edd5a5';
    $('.rig svg').style.setProperty('--coat',coat);
    $('.test-line').style.opacity=Math.sin(Math.PI*ease(x-3.4));
    $('.test-line').setAttribute('transform','translate('+600*ease(x-3.4)+' 0)');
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
  new ResizeObserver(schedule).observe($('main'));
  reduce.addEventListener('change',schedule);
  draw();
})();
