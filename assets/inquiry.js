(()=>{
  const {$,$$,t,catalog,node,storage}=Taimai;
  const transfer=$('.transfer');
  const fields=$$('main input:not([type=file]),main select,main textarea');
  const form=$('#inquiry-form');
  const params=new URLSearchParams(location.search);
  const ids=[...new Set(params.getAll('product'))].filter(id=>catalog.some(p=>p.id===id)).slice(0,3);
  const chosen=ids.map(id=>catalog.find(p=>p.id===id));
  const context=params.get('draft')||'';
  const topic=['quality','compliance','honors'].find(k=>k===params.get('topic'))||'';
  const draftKey=topic+'draft:'+location.pathname+':'+ids.join(',')+':'+context;
  const draft=storage.get(draftKey,null);
  const opened=storage.get(draftKey+':open',null);
  if(opened)$$('main details').forEach((el,i)=>el.open=!!opened[i]);
  for(const group of $$('main details'))group.addEventListener('toggle',()=>{
    storage.set(draftKey+':open',$$('main details').map(el=>el.open));
  });
  const data=storage.get('transfer:'+context,{});
  function save(){
    storage.set(draftKey,fields.map(el=>el.type==='checkbox'?el.checked:el.value));
  }
  if(draft)fields.forEach((el,i)=>{
    if(draft[i]!=null)el[el.type==='checkbox'?'checked':'value']=draft[i];
  });
  document.addEventListener('input',save);
  if(transfer){
    const custom=!!$('.oem-forms');
    const primary=$$('.request input,.request select');
    const transferId=new URL(transfer.href).searchParams.get('product')||'oem';
    function summary(language){
      const translated=typeof language==='string';
      const read=k=>translated?Taimai.dict[language][k]:t(k);
      function labelOf(el){
        if(!translated)return el.textContent.trim();
        const copy=el.cloneNode(true);
        for(const span of $$('[data-i18n]',copy))span.textContent=read(span.dataset.i18n);
        return copy.textContent.trim();
      }
      const lines=primary.filter(x=>x.value.trim()).map(x=>read(x.name)+' · '+(x.tagName==='SELECT'?read(x.value):x.value.trim()));
      for(const card of $$('.oem-form-card')){
        const group=[];
        for(const input of $$('input,textarea',card)){
          const check=input.type==='checkbox';
          if(check?!input.checked:!input.value.trim())continue;
          let label=labelOf(input.closest('label'));
          if(check){
            const legend=input.closest('fieldset')?.querySelector('legend');
            group.push((legend?labelOf(legend)+' · ':'')+label);
          }else group.push(label+' · '+input.value.trim()+(input.step==='0.1'?' mm':''));
        }
        if(group.length)lines.push(labelOf($('summary',card)),...group);
      }
      const text=lines.join('\n');
      if(translated)return text;
      $$('output.summary').forEach(el=>el.textContent=text||t('specs'));
      const mail=$('.oem-forms-footer a[href^="mailto"]');
      if(mail)mail.href='mailto:sales11@gdtaimai.com?subject=OEM%2FODM&body='+encodeURIComponent(text);
      return text;
    }
    document.addEventListener('input',summary);
    document.addEventListener('translated',summary);
    window.addEventListener('pageshow',summary);
    summary();
    for(const a of $$('.transfer')){
      a.onclick=e=>{
        const bad=fields.find(f=>!f.validity.valid);
        if(bad){
          e.preventDefault();
          const card=bad.closest('details');if(card)card.open=true;
          bad.reportValidity();return;
        }
        const localized=Object.fromEntries(Object.keys(Taimai.dict).map(code=>[code,summary(code)]));
        const info={text:summary(),localized,family:$('[name=family]')?.value||'',qty:$('[name=qty]').value,custom};
        const url=new URL(a.href);
        // Reuse the same draft when a buyer goes back without changing specifications.
        const last=storage.get('last:'+transferId,'');
        const token=last&&JSON.stringify(storage.get('transfer:'+last,null))===JSON.stringify(info)
          ?last:Date.now().toString(36);
        storage.set('last:'+transferId,token);
        if(storage.set('transfer:'+token,info))url.searchParams.set('draft',token);
        else if(info.text){e.preventDefault();$('output').textContent=t('fail')+'\n'+info.text;return}
        a.href=url;
      };
    }
    return;
  }
  if(!form)return;
  const {Product,Quantity,Details}=form.elements;
  const file=$('#file'),remove=$('#remove-file'),status=$('#status'),progress=$('progress');
  let result='',number='',busy=false,local=false;
  if(!draft){
    Product.value=chosen.length&&chosen.every(p=>p.family===chosen[0].family)?chosen[0].family:(data.family||(data.custom?'oem':''));
    Quantity.value=data.qty||'';Details.value=data.localized?.[document.documentElement.lang]||data.text||(topic?t(topic)+' — '+t('docs'):'');
  }
  const selection=()=>chosen.map(p=>t(p.key)+' ['+p.id+']').join('\n');
  function refresh(){
    if(chosen.length)$('#selected').replaceChildren(node('strong',t('selection')),node('p',selection()));
    status.textContent=t(result)+(number?' · '+number:'');
    for(const f of fields)if(f.getAttribute('aria-invalid')==='true')validate(f);
  }
  function report(k,id=''){result=k;number=id;refresh()}
  function validate(f){
    if(!f.required)return true;
    const key=!f.value.trim()?'required':f.type==='email'&&(!f.validity.valid||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value))?'invalid':'';
    const error=f.parentElement.querySelector('small')||node('small','','error');
    error.id='error-'+f.name;error.textContent=t(key);
    f.parentElement.append(error);
    f.setAttribute('aria-invalid',String(!!key));f.setAttribute('aria-describedby',error.id);
    return !key;
  }
  // Translate only generated summaries. Free text belongs to the buyer.
  document.addEventListener('translated',()=>{
    const lang=document.documentElement.lang;
    const generated=Object.values(data.localized||{});
    if(generated.includes(Details.value))Details.value=data.localized[lang];
    if(topic&&Object.values(Taimai.dict).some(d=>Details.value===d[topic]+' — '+d.docs))Details.value=t(topic)+' — '+t('docs');
    refresh();
  });
  refresh();
  for(const f of fields)f.onblur=()=>validate(f);
  form.oninput=e=>{report('');if(e.target.hasAttribute('aria-invalid'))validate(e.target)};
  const validFile=f=>f.size>0&&f.size<=5*1024*1024&&/\.(png|pdf|jpe?g)$/i.test(f.name);
  file.onchange=()=>{remove.hidden=!file.files.length;report(file.files[0]&&!validFile(file.files[0])?'tooBig':'')};
  remove.onclick=()=>{file.value='';remove.hidden=true;report('');file.focus()};
  function upload(payload){
    return new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();
      xhr.open('POST','./api/inquiries');xhr.timeout=30000;
      xhr.setRequestHeader('Content-Type','application/json');
      xhr.upload.onprogress=e=>{if(e.lengthComputable)progress.value=100*e.loaded/e.total};
      xhr.onload=()=>resolve(xhr);xhr.onerror=xhr.ontimeout=reject;
      xhr.send(JSON.stringify(payload));
    });
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy)return;
    const invalid=fields.filter(f=>!validate(f));
    if(invalid.length){invalid[0].focus();return}
    const values=Object.fromEntries(new FormData(form));
    values.Product=Product.value?Product.selectedOptions[0].textContent:'';
    values.Selection=selection();values.Language=document.documentElement.lang;
    if(e.submitter===$('#email')||!local){
      const text=Object.entries(values).map(([k,v])=>k+': '+v).join('\n');
      location.href='mailto:sales11@gdtaimai.com?subject=BECASSO%20inquiry&body='+encodeURIComponent(text);
      return;
    }
    const f=file.files[0];
    if(f&&!validFile(f)){report('tooBig');return}
    busy=true;report('');progress.hidden=!f;progress.value=0;
    const controls=$$('input,button,select,textarea',form);
    controls.forEach(el=>el.disabled=true);
    try{
      let attachment=null;
      if(f){
        const reader=new FileReader();
        const url=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
        attachment={name:f.name,base64:url.split(',')[1]};
      }
      const r=await upload({...values,ids,file:attachment});
      if(r.status===201&&JSON.parse(r.responseText).id){
        storage.set(draftKey,null);storage.set('transfer:'+context,null);
        report('receipt',JSON.parse(r.responseText).id);
      }else report(r.status===429?'wait':[413,415].includes(r.status)?'tooBig':'fail');
    }catch{report('fail')}
    finally{busy=false;progress.hidden=true;controls.forEach(el=>el.disabled=false)}
  };
})();
