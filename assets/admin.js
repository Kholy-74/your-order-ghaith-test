// Admin page: brand owner logs in with email/password and manages ONLY
// their own products. No GitHub interaction. With Supabase configured this
// uses Supabase Auth + REST with RLS; without it, a local demo mode runs
// in this browser only (for testing the flow).
const cfg = window.STORE_CONFIG || {};
const demo = !cfg.supabaseUrl || !cfg.supabaseAnonKey;
let token = sessionStorage.getItem("yo_token") || "";
const $ = id => document.getElementById(id);
function msg(id, text, ok){ const e=$(id); e.textContent=text; e.className="msg "+(ok===true?"ok":ok===false?"err":""); }
function headers(auth){
  const h = {"apikey": cfg.supabaseAnonKey, "Content-Type": "application/json"};
  if(auth && token) h["Authorization"] = "Bearer " + token;
  return h;
}
async function login(email, password){
  if(demo){
    if(!email || password.length < 4) throw new Error("بيانات الدخول غير صحيحة (وضع تجريبي: أي بريد وكلمة سر 4 حروف فأكثر).");
    token = "demo"; sessionStorage.setItem("yo_token", token); return;
  }
  const r = await fetch(cfg.supabaseUrl + "/auth/v1/token?grant_type=password", {
    method: "POST", headers: headers(false),
    body: JSON.stringify({email, password})
  });
  const d = await r.json();
  if(!r.ok) throw new Error("بيانات الدخول غير صحيحة.");
  token = d.access_token; sessionStorage.setItem("yo_token", token);
}
function demoProducts(){ try { return JSON.parse(localStorage.getItem("yo_demo_products") || "[]"); } catch(e){ return []; } }
async function listProducts(){
  if(demo) return demoProducts();
  const r = await fetch(cfg.supabaseUrl + "/rest/v1/products?store_slug=eq." + encodeURIComponent(cfg.storeSlug) + "&select=*&order=created_at.desc",
    {headers: headers(true)});
  if(!r.ok) throw new Error("تعذر تحميل المنتجات.");
  return r.json();
}
async function addProduct(p){
  if(demo){
    const list = demoProducts();
    p.id = "demo-" + Date.now(); list.unshift(p);
    localStorage.setItem("yo_demo_products", JSON.stringify(list)); return;
  }
  const r = await fetch(cfg.supabaseUrl + "/rest/v1/products", {
    method: "POST", headers: {...headers(true), "Prefer": "return=representation"},
    body: JSON.stringify({...p, store_slug: cfg.storeSlug})
  });
  if(!r.ok){ const d=await r.json().catch(()=>({})); throw new Error("تعذر إضافة المنتج. " + (d.message||d.hint||"تحقق من البيانات وصلاحيات حسابك.")); }
}
async function updateProduct(id, p){
  if(demo){
    const list = demoProducts().map(x => x.id === id ? {...x, ...p} : x);
    localStorage.setItem("yo_demo_products", JSON.stringify(list)); return;
  }
  const r = await fetch(cfg.supabaseUrl + "/rest/v1/products?id=eq." + encodeURIComponent(id), {
    method: "PATCH", headers: {...headers(true), "Prefer": "return=representation"},
    body: JSON.stringify(p)
  });
  if(!r.ok){ const d=await r.json().catch(()=>({})); throw new Error("تعذر حفظ التعديل. " + (d.message||d.hint||"تحقق من البيانات وصلاحيات حسابك.")); }
}
let editingId = null;
function startEdit(p){
  editingId = p.id;
  $("form-title").textContent = "تعديل منتج";
  $("submit-btn").textContent = "حفظ التعديل";
  $("cancel-edit").hidden = false;
  $("p-name").value = p.name || "";
  $("p-price").value = p.price != null ? p.price : "";
  $("p-price-label").value = p.price_label || "";
  $("p-desc").value = p.description || "";
  $("p-image").value = p.image || "";
  $("p-available").checked = !!p.available;
  updatePreview();
  window.scrollTo({top: 0, behavior: "smooth"});
}
function cancelEdit(){
  editingId = null;
  $("form-title").textContent = "منتج جديد";
  $("submit-btn").textContent = "إضافة المنتج";
  $("cancel-edit").hidden = true;
  $("product-form").reset(); $("p-available").checked = true; updatePreview();
}
function updatePreview(){
  const img = $("img-preview"); const url = $("p-image").value.trim();
  if(url){ img.src = url; img.style.display = "block"; } else { img.removeAttribute("src"); img.style.display = "none"; }
}
async function deleteProduct(id){
  if(demo){
    localStorage.setItem("yo_demo_products", JSON.stringify(demoProducts().filter(p => p.id !== id))); return;
  }
  const r = await fetch(cfg.supabaseUrl + "/rest/v1/products?id=eq." + encodeURIComponent(id),
    {method: "DELETE", headers: headers(true)});
  if(!r.ok) throw new Error("تعذر حذف المنتج.");
}
function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
async function render(){
  const grid = $("my-products"); grid.replaceChildren();
  const list = await listProducts();
  if(!list.length) grid.append(el("p", "empty", "لا توجد منتجات بعد. أضف أول منتج من النموذج فوق."));
  list.forEach(p => {
    const card = el("article", "card");
    if(p.image){ const img = document.createElement("img"); img.src = p.image; img.alt = p.name || ""; card.append(img); }
    const body = el("div", "body");
    body.append(el("h3", null, p.name || ""));
    body.append(el("div", "price", p.price != null ? Number(p.price).toLocaleString("ar-EG") + " جنيه" : (p.price_label || "السعر عند الطلب")));
    body.append(el("span", "badge " + (p.available ? "on" : "off"), p.available ? "متاح" : "غير متاح حاليًا"));
    if(p.description) body.append(el("p", null, p.description));
    const row = el("p", "row", "");
    const edit = el("button", "btn ghost", "تعديل");
    edit.onclick = () => startEdit(p);
    const del = el("button", "btn danger", "حذف");
    del.onclick = async () => {
      if(!confirm("متأكد من حذف المنتج؟")) return;
      try { await deleteProduct(p.id); msg("admin-msg", "تم حذف المنتج.", true); await render(); }
      catch(e){ msg("admin-msg", e.message, false); }
    };
    row.append(edit, del);
    body.append(row);
    card.append(body); grid.append(card);
  });
}
function showAdmin(){
  $("login-section").hidden = true; $("admin-section").hidden = false;
  if(demo) msg("admin-msg", "وضع تجريبي محلي: المنتجات تحفظ في هذا المتصفح فقط حتى يتم ربط قاعدة البيانات.");
  render().catch(e => msg("admin-msg", e.message));
}
$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  try { await login($("email").value.trim(), $("password").value); showAdmin(); }
  catch(err){ msg("login-msg", err.message, false); }
});
$("forgot").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if(!email){ msg("login-msg", "اكتب بريدك الإلكتروني الأول ثم اضغط نسيت كلمة السر.", false); return; }
  if(demo){ msg("login-msg", "وضع تجريبي: سجل دخول بأي كلمة سر 4 حروف فأكثر.", true); return; }
  try {
    const r = await fetch(cfg.supabaseUrl + "/auth/v1/recover", {
      method: "POST", headers: headers(false),
      body: JSON.stringify({email, options: {redirectTo: location.href}})
    });
    if(!r.ok) throw new Error("تعذر إرسال رابط الاستعادة. حاول مرة أخرى.");
    msg("login-msg", "تم إرسال رابط تعيين كلمة سر جديدة إلى بريدك. افتح الرابط من الإيميل.", true);
  } catch(err){ msg("login-msg", err.message, false); }
});
$("logout").addEventListener("click", () => {
  token = ""; sessionStorage.removeItem("yo_token");
  $("admin-section").hidden = true; $("login-section").hidden = false;
});
$("product-form").addEventListener("submit", async e => {
  e.preventDefault();
  const priceRaw = $("p-price").value;
  const p = {
    name: $("p-name").value.trim(),
    price: priceRaw === "" ? null : Number(priceRaw),
    price_label: $("p-price-label").value.trim() || null,
    description: $("p-desc").value.trim(),
    image: $("p-image").value.trim() || null,
    available: $("p-available").checked
  };
  const btn = $("submit-btn"); btn.disabled = true;
  try {
    if(editingId){ await updateProduct(editingId, p); msg("admin-msg", "تم حفظ التعديل بنجاح ✅", true); }
    else { await addProduct(p); msg("admin-msg", "تمت إضافة المنتج بنجاح ✅", true); }
    cancelEdit();
    await render();
  } catch(err){ msg("admin-msg", err.message, false); }
  btn.disabled = false;
});
$("cancel-edit").addEventListener("click", cancelEdit);
$("p-file").addEventListener("change", async () => {
  const file = $("p-file").files[0];
  if(!file) return;
  if(demo){
    const reader = new FileReader();
    reader.onload = () => { $("p-image").value = ""; const img=$("img-preview"); img.src=reader.result; img.style.display="block"; };
    reader.readAsDataURL(file); return;
  }
  msg("admin-msg", "جاري رفع الصورة...");
  try {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = cfg.storeSlug + "/" + Date.now() + "." + (ext || "jpg");
    const r = await fetch(cfg.supabaseUrl + "/storage/v1/object/product-images/" + path, {
      method: "POST",
      headers: {"apikey": cfg.supabaseAnonKey, "Authorization": "Bearer " + token, "Content-Type": file.type || "image/jpeg", "x-upsert": "true"},
      body: file
    });
    if(!r.ok) throw new Error("تعذر رفع الصورة. تحقق من صلاحيات حسابك وحاول مرة أخرى.");
    $("p-image").value = cfg.supabaseUrl + "/storage/v1/object/public/product-images/" + path;
    updatePreview();
    msg("admin-msg", "تم إرفاق الصورة بنجاح ✅", true);
  } catch(err){ msg("admin-msg", err.message, false); }
});
// Invitation / password-recovery link lands here with tokens in the URL hash.
const hashParams = new URLSearchParams(location.hash.replace(/^#/, ""));
if(hashParams.get("access_token") && ["invite","recovery","signup"].includes(hashParams.get("type") || "")){
  token = hashParams.get("access_token");
  sessionStorage.setItem("yo_token", token);
  history.replaceState(null, "", location.pathname);
  $("login-section").hidden = true;
  $("setpass-section").hidden = false;
} else if(token) showAdmin();
$("setpass-form").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const r = await fetch(cfg.supabaseUrl + "/auth/v1/user", {
      method: "PUT", headers: headers(true),
      body: JSON.stringify({password: $("new-password").value})
    });
    if(!r.ok) throw new Error("تعذر حفظ كلمة السر. اطلب دعوة جديدة وحاول مرة أخرى.");
    $("setpass-section").hidden = true;
    showAdmin();
  } catch(err){ msg("setpass-msg", err.message, false); }
});
