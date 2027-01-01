# GHAITH STORE — YOUR ORDER test store

Static store (Jamstack) hosted on GitHub Pages.

- `index.html` + `assets/` = storefront code and design (programmer only).
- `data/store.json` = brand, about, contact (programmer only).
- `data/products.json` = products data (changed only by the add-product workflow).
- `data/allowed_users.json` = GitHub usernames allowed to add products.

## How the brand owner adds a product
1. Open **Issues → New issue → إضافة منتج جديد**.
2. Fill the form (name, price, description, image link, availability).
3. Submit. A GitHub Actions workflow validates the data and the user,
   appends the product to `data/products.json`, and closes the issue.
4. The product appears on the site within minutes.

The brand owner has **no write access** to code, design, Actions or settings.
