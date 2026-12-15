CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL CHECK(price >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Açaí',
  active INTEGER NOT NULL DEFAULT 1,
  stock INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS addons (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  price REAL NOT NULL CHECK(price >= 0),
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_address TEXT NOT NULL DEFAULT '',
  fulfillment TEXT NOT NULL DEFAULT 'delivery',
  subtotal REAL NOT NULL,
  delivery_fee REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  mp_preference_id TEXT,
  mp_payment_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_price REAL NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

INSERT OR IGNORE INTO products (id,name,description,price,image_url,category,active,stock) VALUES
('acai-classico','Açaí Tropical','Açaí cremoso, banana, morango e leite em pó.',19.90,'https://images.unsplash.com/photo-1590301157890-4810ed352733?auto=format&fit=crop&w=900&q=85','Açaí',1,999),
('acai-morango','Morango Lovers','Açaí na medida, morangos fresquinhos e creme.',22.90,'https://images.unsplash.com/photo-1505252585461-04db1eb84625?auto=format&fit=crop&w=900&q=85','Açaí',1,999),
('acai-nutella','Tentação de Nutella','Açaí, Nutella generosa e farofa crocante.',25.90,'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=900&q=85','Especiais',1,999),
('barca','Barca Tropical','Uma explosão para compartilhar: açaí e toppings.',39.90,'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=900&q=85','Especiais',1,999),
('cupuaçu','Creme de Cupuaçu','Leve, azedinho e super cremoso.',18.90,'https://images.unsplash.com/photo-1488900128323-21503983a07e?auto=format&fit=crop&w=900&q=85','Cremes',1,999),
('vitamina','Vitamina Tropical','Frutas batidas na hora, geladinha e deliciosa.',16.90,'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=900&q=85','Bebidas',1,999);

INSERT OR IGNORE INTO addons (id,name,price,active) VALUES
('leite-po','Leite em pó',2.50,1),('leite-condensado','Leite condensado',2.50,1),
('nutella','Nutella',4.50,1),('morango','Morango',3.00,1),('banana','Banana',2.00,1),
('granola','Granola',2.00,1),('pacoca','Paçoca',2.00,1),('confetes','Confetes',2.00,1);
INSERT OR IGNORE INTO settings (key,value) VALUES ('delivery_fee','0'),('store_open','true');
