# 🖥️ ION CYPHER — E-Commerce Store

A full-stack fragrance e-commerce platform with **Tech + Hacker vibe**, complete admin dashboard, and WooCommerce-style management.

---

## 🚀 TECH STACK

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vanilla CSS (no framework needed) |
| Backend | Node.js + Express |
| Database | SQLite (via sql.js) |
| Auth | JWT + bcryptjs |

---

## 📂 PROJECT STRUCTURE

```
cypher-store/
├── backend/
│   ├── server.js        ← Full REST API
│   └── cypher.db        ← SQLite database (auto-created)
└── frontend/
    └── index.html       ← Complete React app (single file)
```

---

## ⚡ SETUP & RUN

### Step 1: Start the Backend API

```bash
cd backend
node server.js
```

API runs at: `http://localhost:3001`

### Step 2: Open the Frontend

Simply open `frontend/index.html` in your browser — **no build step needed!**

Or serve it with any static server:
```bash
cd frontend
npx serve .
```

---

## 🔑 DEFAULT ADMIN LOGIN

```
Email:    admin@cypher.com
Password: admin123
```

After login, click **ADMIN** in the navbar to access the dashboard.

---

## ✨ FEATURES

### 🛍️ Store Frontend
- Hero section with hacker/cyber aesthetic
- Product grid with filters, search, categories
- Product detail page with specs
- Shopping cart (sidebar, persistent)
- Checkout with COD/Card/Bank options
- User registration & login

### 🎛️ Admin Dashboard
- **Dashboard** — Revenue chart, order stats, recent orders
- **Products** — Add/Edit/Delete products, images, specs, badges, pricing
- **Orders** — View all orders, update status, order details
- **Users** — View all registered customers
- **Settings** — Store name, tagline, email, colors, shipping

---

## 🎨 DESIGN FEATURES

- Dark cyber/hacker aesthetic (inspired by reference image)
- Animated scanlines + grid overlay
- Orbitron + Share Tech Mono + Rajdhani fonts
- Cyan (#00E5CC) + Gold (#D4A017) color scheme
- Glowing borders, smooth hover effects
- Boot/loading screen animation
- Terminal-style text throughout

---

## 📡 API ENDPOINTS

```
POST /api/auth/login          Login
POST /api/auth/register       Register

GET  /api/products            List products
GET  /api/products/:id        Single product
POST /api/products            Add product (admin)
PUT  /api/products/:id        Update product (admin)
DELETE /api/products/:id      Delete product (admin)

GET  /api/orders              All orders (admin)
POST /api/orders              Place order
PUT  /api/orders/:id/status   Update status (admin)

GET  /api/dashboard/stats     Dashboard stats (admin)
GET  /api/users               All users (admin)
GET  /api/settings            Store settings
PUT  /api/settings            Update settings (admin)
```

---

## 🔧 CUSTOMIZATION

- Edit products via Admin Dashboard → Products
- Change store name/branding via Admin → Settings
- Add new categories by creating products with new category names
- Images: Use any direct image URL (Unsplash, your own hosting, etc.)
