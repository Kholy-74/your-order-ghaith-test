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
    const pl=document.getElementById("phone-link");pl.href="tel:+2"+store.phone;pl.textContent="اتصل بينا "+store.phone;}
  const social=document.getElementById("social-line");
  Object.entries(store.social||{}).forEach(([name,url])=>{const a=el("a","btn ghost",name);a.href=url;a.target="_blank";a.rel="noopener";social.append(a);});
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
