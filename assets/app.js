// YOUR ORDER template: renders store + products from data/*.json only.
// Product data is inserted with textContent (never innerHTML) to block XSS.
async function loadJSON(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw new Error(path);return r.json();}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
(async()=>{
  const store=await loadJSON("data/store.json");
  document.title=store.brand+" | "+store.brand_ar;
  document.getElementById("brand-ar").textContent=store.brand_ar;
  document.getElementById("brand-en").textContent=store.brand;
  document.getElementById("slogan").textContent=store.slogan||"";
  document.getElementById("store-desc").textContent=store.description||"";
  document.getElementById("about").textContent=store.about||"";
  const wa=document.getElementById("whatsapp-link");
  wa.href=store.whatsapp_link||("https://wa.me/"+store.whatsapp);
  if(store.email){document.getElementById("email-line").hidden=false;const a=document.getElementById("email-link");a.textContent=store.email;a.href="mailto:"+store.email;}
  if(store.phone){document.getElementById("phone-line").textContent="للتواصل وطلب الأوردرات: "+store.phone;
    const pl=document.getElementById("phone-link");pl.href="tel:+2"+store.phone;pl.title="اتصل بينا "+store.phone;const fp=document.getElementById("footer-phone");if(fp)fp.textContent=store.phone;}
  const ICONS={
    "واتساب":'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.89.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.13-.27-.2-.57-.35M12.04 21.79h-.01a9.77 9.77 0 0 1-4.98-1.36l-.36-.21-3.7.97 1-3.61-.24-.37a9.77 9.77 0 1 1 8.29 4.58m0-21.56C5.5.23.16 5.57.16 12.12c0 2.09.55 4.13 1.59 5.93L.06 24l6.09-1.6a11.86 11.86 0 0 0 5.88 1.5h.01c6.54 0 11.88-5.34 11.88-11.89C23.92 5.57 18.58.23 12.04.23"/></svg>',
    "انستجرام":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.15" fill="currentColor" stroke="none"/></svg>',
    "فيس بوك":'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.52 1.5-3.9 3.77-3.9 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.45 2.9h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94"/></svg>',
    "تيك توك":'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.9 2.9 0 1 1-2.31-2.84v-3.5a6.37 6.37 0 1 0 5.76 6.33V8.75a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.18"/></svg>',
    "الموقع الرسمي":'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.6 3.9 5.8 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-5.8-3.9-9.5S9.4 5.1 12 2.5z"/></svg>'
  };
  const social=document.getElementById("social-line");
  Object.entries(store.social||{}).forEach(([name,url])=>{
    const a=el("a","social-btn");a.href=url;a.target="_blank";a.rel="noopener";a.title=name;a.setAttribute("aria-label",name);
    const ic=el("span","social-icon");ic.innerHTML=ICONS[name]||ICONS["الموقع الرسمي"];
    a.append(ic,el("span","social-label",name));
    social.append(a);
  });
  let products=null;
  const cfg=window.STORE_CONFIG||{};
  if(cfg.supabaseUrl&&cfg.supabaseAnonKey){
    try{
      const r=await fetch(cfg.supabaseUrl+"/rest/v1/products?store_slug=eq."+encodeURIComponent(cfg.storeSlug)+"&select=*&order=created_at.desc",{headers:{"apikey":cfg.supabaseAnonKey}});
      if(r.ok)products=await r.json();
    }catch(e){}
  }
  if(!products||!products.length){
    try{const demo=JSON.parse(localStorage.getItem("yo_demo_products")||"[]");if(demo.length)products=demo;}catch(e){}
  }
  if(!products)products=await loadJSON("data/products.json");
  const grid=document.getElementById("products");
  const list=Array.isArray(products)?products:[];
  function render(items){
    grid.replaceChildren();
    document.getElementById("products-empty").hidden=items.length>0;
    items.forEach(p=>{
      const card=el("article","card");
      if(p.image){const img=document.createElement("img");img.src=p.image;img.alt=p.name||"";img.loading="lazy";card.append(img);}
      const body=el("div","body");
      body.append(el("h3",null,p.name||""));
      const price=p.price!=null?Number(p.price).toLocaleString("ar-EG")+" جنيه":(p.price_label||"السعر عند الطلب");
      body.append(el("div","price",price));
      body.append(el("span","badge "+(p.available?"on":"off"),p.available?"متاح":"غير متاح حاليًا"));
      if(p.description)body.append(el("p",null,p.description));
      const order=el("a","btn gold","اطلب عبر واتساب");
      order.href="https://wa.me/"+store.whatsapp+"?text="+encodeURIComponent("السلام عليكم، عاوز أطلب "+(p.name||"")+" من "+store.brand);
      order.target="_blank";order.rel="noopener";
      body.append(order);
      card.append(body);
      grid.append(card);
    });
  }
  render(list);
  const search=document.getElementById("search");
  if(search)search.addEventListener("input",()=>{
    const q=search.value.trim();
    render(q?list.filter(p=>((p.name||"")+" "+(p.description||"")).includes(q)):list);
  });
})().catch(e=>{document.getElementById("products-empty").hidden=false;console.error(e);});
