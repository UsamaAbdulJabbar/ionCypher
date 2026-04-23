const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'cypher_secret_key_2024';
const DB_PATH = path.join(__dirname, 'cypher.db');

app.use(cors());
app.use(express.json());

let db;

async function initDB() {
  const SQL = await initSqlJs();
  
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'customer',
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    sale_price REAL,
    category TEXT,
    stock INTEGER DEFAULT 0,
    image TEXT,
    badge TEXT,
    specs TEXT,
    featured INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    customer_name TEXT,
    customer_email TEXT,
    customer_phone TEXT,
    address TEXT,
    city TEXT,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    payment_method TEXT DEFAULT 'cod',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    price REAL NOT NULL,
    quantity INTEGER NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS cart (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`);

  // Insert admin user if not exists
  const adminCheck = db.exec("SELECT id FROM users WHERE email='admin@cypher.com'");
  if (!adminCheck.length || !adminCheck[0].values.length) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.run("INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)",
      [uuidv4(), 'Admin', 'admin@cypher.com', hashedPassword, 'admin']);
  }

  // Insert sample products
  const prodCheck = db.exec("SELECT COUNT(*) as cnt FROM products");
  const count = prodCheck[0].values[0][0];
  if (count === 0) {
    const sampleProducts = [
      { id: uuidv4(), name: 'ION CYPHER', description: 'Hacker Edition V.1.0 - A dark, mysterious scent that commands presence', price: 75.00, category: 'signature', stock: 50, badge: 'FEATURED', specs: JSON.stringify({CPU:'Code-optimized Scent Engine',RAM:'High-Persistence Fragrance',REM:'Scarlet Vianage',USS:'Tech-optimized Scents'}), featured: 1, image: 'https://images.unsplash.com/photo-1541643600914-78b084683702?w=400' },
      { id: uuidv4(), name: 'VOID PROTOCOL', description: 'Deep woods meets digital static - for the shadow operatives', price: 95.00, sale_price: 80.00, category: 'elite', stock: 30, badge: 'SALE', specs: JSON.stringify({CPU:'Neural-Linked Aroma Processor',RAM:'Dark Matter Persistence',REM:'Black Oud Matrix',USS:'Zero-Day Scent Vector'}), featured: 1, image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400' },
      { id: uuidv4(), name: 'NULL POINTER', description: 'Electric citrus with an undercurrent of encrypted spice', price: 65.00, category: 'classic', stock: 75, badge: 'NEW', specs: JSON.stringify({CPU:'Citrus Kernel v3.2',RAM:'Volatile Citrus Cache',REM:'Electric Pepper Module',USS:'High-Frequency Bergamot'}), featured: 0, image: 'https://images.unsplash.com/photo-1563170351-be82bc888aa4?w=400' },
      { id: uuidv4(), name: 'ROOT ACCESS', description: 'Smoky amber with deep sandalwood - the admin level fragrance', price: 120.00, category: 'elite', stock: 20, badge: 'PREMIUM', specs: JSON.stringify({CPU:'Privilege Escalation Blend',RAM:'Sandalwood Stack Overflow',REM:'Admin Musk Protocol',USS:'Root-level Amber Chain'}), featured: 1, image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=400' },
      { id: uuidv4(), name: 'ZERO DAY', description: 'Fresh aquatic with encrypted floral notes - exploit the senses', price: 55.00, category: 'classic', stock: 100, badge: null, specs: JSON.stringify({CPU:'Aqua-Diffusion Engine',RAM:'Sea Salt Memory Bank',REM:'Floral Exploit Kit',USS:'Fresh Payload Delivery'}), featured: 0, image: 'https://images.unsplash.com/photo-1557053506-4caf3ee59490?w=400' },
      { id: uuidv4(), name: 'DAEMON PROCESS', description: 'Runs in the background of memory - woody musk that lingers', price: 85.00, category: 'signature', stock: 45, badge: 'HOT', specs: JSON.stringify({CPU:'Background Musk Daemon',RAM:'Persistent Memory Leak',REM:'Oak Process Handler',USS:'Long-Running Sillage'}), featured: 1, image: 'https://images.unsplash.com/photo-1594913622746-db7f5d3e6a3d?w=400' },
    ];
    sampleProducts.forEach(p => {
      db.run("INSERT INTO products (id,name,description,price,sale_price,category,stock,badge,specs,featured,image) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        [p.id, p.name, p.description, p.price, p.sale_price||null, p.category, p.stock, p.badge||null, p.specs, p.featured, p.image]);
    });
  }

  // Default settings
  const settingsData = [
    ['store_name', 'ION CYPHER'],
    ['store_tagline', 'DEFINE YOUR PRESENCE'],
    ['currency', 'USD'],
    ['tax_rate', '0'],
    ['shipping_fee', '0'],
    ['store_email', 'hello@ioncypher.com'],
    ['store_phone', '+1 (800) CYPHER'],
    ['theme_primary', '#00ffcc'],
    ['theme_accent', '#d4a017'],
  ];
  settingsData.forEach(([key, value]) => {
    db.run("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", [key, value]);
  });

  saveDB();
  console.log('Database initialized');
}

function saveDB() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function dbAll(sql, params = []) {
  try {
    const result = db.exec(sql.replace(/\?/g, () => {
      const val = params.shift();
      if (val === null || val === undefined) return 'NULL';
      if (typeof val === 'number') return val;
      return `'${String(val).replace(/'/g, "''")}'`;
    }));
    if (!result.length) return [];
    const { columns, values } = result[0];
    return values.map(row => {
      const obj = {};
      columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    });
  } catch (e) { console.error(e); return []; }
}

function dbGet(sql, params = []) {
  const rows = dbAll(sql, params);
  return rows[0] || null;
}

function dbRun(sql, params = []) {
  db.run(sql, params);
  saveDB();
}

// Auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

function adminAuth(req, res, next) {
  auth(req, res, () => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    next();
  });
}

// ============ AUTH ROUTES ============
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = dbGet("SELECT * FROM users WHERE email=?", [email]);
  if (!user || !bcrypt.compareSync(password, user.password))
    return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
  const existing = dbGet("SELECT id FROM users WHERE email=?", [email]);
  if (existing) return res.status(400).json({ error: 'Email already registered' });
  const hashed = bcrypt.hashSync(password, 10);
  const id = uuidv4();
  dbRun("INSERT INTO users (id,name,email,password,role) VALUES (?,?,?,?,?)", [id, name, email, hashed, 'customer']);
  const token = jwt.sign({ id, email, role: 'customer', name }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id, name, email, role: 'customer' } });
});

// ============ PRODUCTS ROUTES ============
app.get('/api/products', (req, res) => {
  const { category, featured, search } = req.query;
  let sql = "SELECT * FROM products WHERE 1=1";
  const params = [];
  if (category) { sql += " AND category=?"; params.push(category); }
  if (featured) { sql += " AND featured=1"; }
  if (search) { sql += " AND (name LIKE ? OR description LIKE ?)"; params.push(`%${search}%`, `%${search}%`); }
  sql += " ORDER BY created_at DESC";
  const products = dbAll(sql, params);
  res.json(products.map(p => ({ ...p, specs: p.specs ? JSON.parse(p.specs) : {} })));
});

app.get('/api/products/:id', (req, res) => {
  const product = dbGet("SELECT * FROM products WHERE id=?", [req.params.id]);
  if (!product) return res.status(404).json({ error: 'Not found' });
  res.json({ ...product, specs: product.specs ? JSON.parse(product.specs) : {} });
});

app.post('/api/products', adminAuth, (req, res) => {
  const { name, description, price, sale_price, category, stock, image, badge, specs, featured } = req.body;
  const id = uuidv4();
  dbRun("INSERT INTO products (id,name,description,price,sale_price,category,stock,image,badge,specs,featured) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    [id, name, description, price, sale_price||null, category, stock||0, image||null, badge||null, specs ? JSON.stringify(specs) : null, featured?1:0]);
  res.json({ id, ...req.body });
});

app.put('/api/products/:id', adminAuth, (req, res) => {
  const { name, description, price, sale_price, category, stock, image, badge, specs, featured } = req.body;
  dbRun("UPDATE products SET name=?,description=?,price=?,sale_price=?,category=?,stock=?,image=?,badge=?,specs=?,featured=? WHERE id=?",
    [name, description, price, sale_price||null, category, stock||0, image||null, badge||null, specs ? JSON.stringify(specs) : null, featured?1:0, req.params.id]);
  res.json({ success: true });
});

app.delete('/api/products/:id', adminAuth, (req, res) => {
  dbRun("DELETE FROM products WHERE id=?", [req.params.id]);
  res.json({ success: true });
});

// ============ ORDERS ROUTES ============
app.get('/api/orders', adminAuth, (req, res) => {
  const orders = dbAll("SELECT * FROM orders ORDER BY created_at DESC");
  const result = orders.map(order => {
    const items = dbAll("SELECT * FROM order_items WHERE order_id=?", [order.id]);
    return { ...order, items };
  });
  res.json(result);
});

app.get('/api/orders/my', auth, (req, res) => {
  const orders = dbAll("SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC", [req.user.id]);
  const result = orders.map(order => {
    const items = dbAll("SELECT * FROM order_items WHERE order_id=?", [order.id]);
    return { ...order, items };
  });
  res.json(result);
});

app.post('/api/orders', (req, res) => {
  const { customer_name, customer_email, customer_phone, address, city, items, payment_method, notes, user_id } = req.body;
  if (!customer_name || !customer_email || !items || !items.length)
    return res.status(400).json({ error: 'Missing required fields' });
  
  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const orderId = uuidv4();
  
  dbRun("INSERT INTO orders (id,user_id,customer_name,customer_email,customer_phone,address,city,total,payment_method,notes) VALUES (?,?,?,?,?,?,?,?,?,?)",
    [orderId, user_id||null, customer_name, customer_email, customer_phone||null, address||null, city||null, total, payment_method||'cod', notes||null]);
  
  items.forEach(item => {
    dbRun("INSERT INTO order_items (id,order_id,product_id,product_name,price,quantity) VALUES (?,?,?,?,?,?)",
      [uuidv4(), orderId, item.product_id, item.product_name, item.price, item.quantity]);
    dbRun("UPDATE products SET stock = MAX(0, stock - ?) WHERE id=?", [item.quantity, item.product_id]);
  });
  
  res.json({ success: true, order_id: orderId });
});

app.put('/api/orders/:id/status', adminAuth, (req, res) => {
  dbRun("UPDATE orders SET status=? WHERE id=?", [req.body.status, req.params.id]);
  res.json({ success: true });
});

app.delete('/api/orders/:id', adminAuth, (req, res) => {
  dbRun("DELETE FROM order_items WHERE order_id=?", [req.params.id]);
  dbRun("DELETE FROM orders WHERE id=?", [req.params.id]);
  res.json({ success: true });
});

// ============ DASHBOARD STATS ============
app.get('/api/dashboard/stats', adminAuth, (req, res) => {
  const totalRevenue = dbGet("SELECT SUM(total) as rev FROM orders WHERE status != 'cancelled'");
  const totalOrders = dbGet("SELECT COUNT(*) as cnt FROM orders");
  const totalProducts = dbGet("SELECT COUNT(*) as cnt FROM products");
  const totalCustomers = dbGet("SELECT COUNT(*) as cnt FROM users WHERE role='customer'");
  const recentOrders = dbAll("SELECT * FROM orders ORDER BY created_at DESC LIMIT 5");
  const topProducts = dbAll("SELECT p.name, SUM(oi.quantity) as sold FROM order_items oi JOIN products p ON oi.product_id=p.id GROUP BY oi.product_id ORDER BY sold DESC LIMIT 5");
  const ordersByStatus = dbAll("SELECT status, COUNT(*) as cnt FROM orders GROUP BY status");
  
  // Monthly revenue (last 6 months)
  const monthlyRevenue = dbAll(`SELECT strftime('%Y-%m', created_at) as month, SUM(total) as revenue FROM orders WHERE status != 'cancelled' GROUP BY month ORDER BY month DESC LIMIT 6`);
  
  res.json({
    totalRevenue: totalRevenue?.rev || 0,
    totalOrders: totalOrders?.cnt || 0,
    totalProducts: totalProducts?.cnt || 0,
    totalCustomers: totalCustomers?.cnt || 0,
    recentOrders,
    topProducts,
    ordersByStatus,
    monthlyRevenue: monthlyRevenue.reverse(),
  });
});

// ============ USERS ROUTES ============
app.get('/api/users', adminAuth, (req, res) => {
  const users = dbAll("SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC");
  res.json(users);
});

app.delete('/api/users/:id', adminAuth, (req, res) => {
  dbRun("DELETE FROM users WHERE id=? AND role!='admin'", [req.params.id]);
  res.json({ success: true });
});

// ============ SETTINGS ============
app.get('/api/settings', (req, res) => {
  const settings = dbAll("SELECT * FROM settings");
  const obj = {};
  settings.forEach(s => obj[s.key] = s.value);
  res.json(obj);
});

app.put('/api/settings', adminAuth, (req, res) => {
  Object.entries(req.body).forEach(([key, value]) => {
    dbRun("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [key, value]);
  });
  res.json({ success: true });
});

// ============ CATEGORIES ============
app.get('/api/categories', (req, res) => {
  const cats = dbAll("SELECT category, COUNT(*) as count FROM products GROUP BY category");
  res.json(cats);
});

initDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Cypher API running on port ${PORT}`));
});
