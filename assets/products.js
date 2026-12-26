(()=>{
  const {$,$$,t,catalog,storage,show,node,dict}=Taimai;
  const q=$('#query'), family=$('#family'), cav=$('#cav');
  const cards=$$('.model-link'),checks=$$('.model-link input');
  const bar=$('.comparebar');
  let selected=storage.get('compare',[]).filter(id=>catalog.some(p=>p.id===id)).slice(0,3);
  function filter(){
    const term=q.value.trim().toLowerCase();
    let count=0;
    cards.forEach((card,i)=>{
      const p=catalog[i];
      const match=[p.id,...Object.values(dict).flatMap(d=>[d[p.key],d[p.use],d[p.family]])].join(' ').toLowerCase().includes(term);
      card.hidden=!(match&&(family.value==='all'||family.value===p.family)&&(cav.value==='all'||+cav.value===p.cav));
      if(!card.hidden)count++;
    });
    $$('.category-section').forEach(s=>s.hidden=!$('.model-link:not([hidden])',s));
    $('.result').textContent=count?t('nav_products')+' · '+count:t('empty');
    $('.tiles').hidden=count!==catalog.length;
    history.replaceState({...history.state,filters:[q.value,family.value,cav.value]},'');
  }
  function apply([text='',key='all',num='all']=[]){
    q.value=text;family.value=key;cav.value=num;filter();
  }
  function sync(){
    bar.hidden=!selected.length;
    document.body.classList.toggle('comparing',!!selected.length);
    $('#compare b').textContent=selected.length+' / 3';
    for(const c of checks){
      c.checked=selected.includes(c.value);
      c.disabled=!c.checked&&selected.length===3;
    }
    storage.set('compare',selected);
  }
  function compare(){
    const box=node('div',null,'comparison');
    box.append(node('h2',t('compare')));
    for(const id of selected){
      const p=catalog.find(p=>p.id===id);
      const col=node('article');
      const link=node('a',t(p.key)+' ↗');link.href='products/'+id+'.html';
      col.append(link,node('p',id),node('p',t(p.use)));
      if(p.cav)col.append(node('strong',t('cav')+' · '+p.cav));
      const remove=node('button',t('remove'),'plain');
      remove.onclick=()=>{selected=selected.filter(i=>i!==id);sync();if(selected.length){compare();$('.comparison button').focus()}else $('#viewer').close()};
      col.append(remove);box.append(col);
    }
    const a=node('a',t('list'),'btn');
    a.href='contact.html?'+new URLSearchParams(selected.map(id=>['product',id]));
    show(box,node('p',['size','material','finish'].map(t).join(' · ')+' — '+t('specs')),a);
  }
  $('#filter').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('#filter-panel').classList.toggle('open'));
  for(const el of [q,family,cav])el.oninput=filter;
  $('#clear').onclick=()=>{apply();q.focus()};
  $('#reset').onclick=()=>{selected=[];sync()};
  checks.forEach(c=>c.onchange=()=>{selected=c.checked?[...selected,c.value]:selected.filter(id=>id!==c.value);sync()});
  $('#compare').onclick=compare;
  document.addEventListener('translated',filter);
  document.addEventListener('click',e=>{
    if(e.target.closest('a[href*="products.html#"],.tiles a'))apply();
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)selected=storage.get('compare',selected);sync()});
  apply(history.state?.filters);sync();
})();
