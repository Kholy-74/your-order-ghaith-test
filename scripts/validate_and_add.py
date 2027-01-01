#!/usr/bin/env python3
"""Validate an add-product issue and append it to data/products.json.
Only data/products.json is ever modified. Exit 1 with a message on invalid input."""
import json, os, re, sys

body = os.environ.get("ISSUE_BODY", "")
author = os.environ.get("ISSUE_AUTHOR", "")

with open("data/allowed_users.json", encoding="utf-8") as f:
    allowed = json.load(f)
if author not in allowed:
    print(f"المستخدم {author} غير مصرح له بإضافة منتجات.")
    sys.exit(1)

def field(label):
    m = re.search(rf"###\s*{re.escape(label)}\s*\n+(.*?)(?=\n###\s|\Z)", body, re.S)
    if not m:
        return ""
    v = m.group(1).strip()
    return "" if v == "_No response_" else v

name = field("اسم المنتج")
price_raw = field("السعر بالجنيه (رقم فقط، اتركه فارغًا إن لم يوجد سعر ثابت)")
price_label = field("نص السعر البديل (اختياري)")
description = field("وصف المنتج")
image = field("رابط صورة المنتج (اختياري)")
available_raw = field("حالة التوفر")

errors = []
if not (2 <= len(name) <= 120):
    errors.append("اسم المنتج مطلوب (2 إلى 120 حرفًا).")
if not (2 <= len(description) <= 2000):
    errors.append("وصف المنتج مطلوب (حتى 2000 حرف).")
price = None
if price_raw:
    if not re.fullmatch(r"\d+(\.\d{1,2})?", price_raw):
        errors.append("السعر يجب أن يكون رقمًا فقط.")
    else:
        price = float(price_raw)
        if price <= 0 or price > 10000000:
            errors.append("السعر خارج النطاق المسموح.")
if image and not re.fullmatch(r"https://[^\s\"'<>]+", image):
    errors.append("رابط الصورة يجب أن يبدأ بـ https:// وبدون مسافات.")
if "<" in name or "<" in description:
    errors.append("غير مسموح بأكواد HTML في البيانات.")
if errors:
    print("\n".join(errors))
    sys.exit(1)

with open("data/products.json", encoding="utf-8") as f:
    products = json.load(f)
nums = [int(m.group(1)) for p in products if (m := re.match(r"p-\d+-(\d+)", str(p.get("id", ""))))]
new_id = f"p-2027-{(max(nums) + 1) if nums else 1:04d}"
product = {
    "id": new_id,
    "name": name,
    "price": price,
    "price_label": price_label or None,
    "description": description,
    "image": image or None,
    "available": available_raw.strip() == "متاح",
}
products.append(product)
with open("data/products.json", "w", encoding="utf-8") as f:
    json.dump(products, f, ensure_ascii=False, indent=2)
print(f"تمت إضافة المنتج {name} برقم {new_id}")
