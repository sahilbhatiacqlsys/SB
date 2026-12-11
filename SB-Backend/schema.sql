-- MySQL Schema for SB Store (bhatias)
-- Supports both SB-Website and SB-Admin

CREATE DATABASE IF NOT EXISTS bhatias CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER DATABASE bhatias CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bhatias;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(60) DEFAULT 'Super Admin',
  avatar TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE,
  phone VARCHAR(40),
  city VARCHAR(100) DEFAULT 'New Delhi',
  location VARCHAR(120) DEFAULT 'New Delhi, DL',
  joined_date VARCHAR(40),
  orders_count INT DEFAULT 0,
  total_spent DECIMAL(12,2) DEFAULT 0.00,
  status ENUM('active', 'inactive', 'archived') DEFAULT 'active',
  password_hash VARCHAR(255) NULL,
  avatar TEXT,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id VARCHAR(32) NOT NULL,
  label VARCHAR(60) DEFAULT 'Home',
  name VARCHAR(120) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(20) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  is_default TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  web_id VARCHAR(64) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  icon VARCHAR(32) DEFAULT '',
  description TEXT,
  status ENUM('active', 'inactive') DEFAULT 'active',
  item_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sub_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  slug VARCHAR(100) NOT NULL,
  name VARCHAR(120) NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  category VARCHAR(120) NOT NULL,
  category_slug VARCHAR(100),
  sku VARCHAR(64) NOT NULL,
  cost_price DECIMAL(12,2) DEFAULT 0.00,
  price DECIMAL(12,2) NOT NULL,
  original_price DECIMAL(12,2) DEFAULT 0.00,
  stock INT DEFAULT 0,
  status ENUM('active', 'inactive', 'outstock', 'draft', 'archived') DEFAULT 'active',
  badge VARCHAR(64) DEFAULT '',
  img LONGTEXT,
  rating DECIMAL(3,2) DEFAULT 4.80,
  reviews_count INT DEFAULT 0,
  description TEXT,
  features JSON,
  date_label VARCHAR(40),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id VARCHAR(40) PRIMARY KEY,
  product_id INT NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(160),
  rating INT NOT NULL DEFAULT 5,
  review_date VARCHAR(40),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(32) PRIMARY KEY,
  customer_id VARCHAR(32),
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(40),
  email VARCHAR(160),
  items_summary TEXT,
  amount DECIMAL(12,2) NOT NULL,
  subtotal DECIMAL(12,2) DEFAULT 0.00,
  discount DECIMAL(12,2) DEFAULT 0.00,
  shipping DECIMAL(12,2) DEFAULT 0.00,
  coupon_code VARCHAR(64) DEFAULT NULL,
  payment_type VARCHAR(20) DEFAULT 'Paid',
  payment_method VARCHAR(80),
  status VARCHAR(40) DEFAULT 'order placed',
  shipping_method VARCHAR(120) DEFAULT '',
  tracking_number VARCHAR(80) DEFAULT '',
  tracking_url TEXT DEFAULT NULL,
  show_shipping_to_customer TINYINT(1) NOT NULL DEFAULT 1,
  show_tracking_to_customer TINYINT(1) NOT NULL DEFAULT 1,
  estimated_delivery VARCHAR(60) DEFAULT '',
  shipping_address JSON,
  status_history JSON,
  order_date DATE,
  time_label VARCHAR(60),
  rating INT DEFAULT NULL,
  rating_comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(32) NOT NULL,
  product_id INT,
  product_name VARCHAR(200) NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  img LONGTEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS coupons (
  id VARCHAR(32) PRIMARY KEY,
  code VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  type ENUM('percentage', 'fixed', 'shipping') NOT NULL DEFAULT 'percentage',
  value_label VARCHAR(40) NOT NULL,
  discount_value DECIMAL(10,2) DEFAULT 0.00,
  min_purchase DECIMAL(10,2) DEFAULT 0.00,
  usage_count INT DEFAULT 0,
  usage_limit INT DEFAULT 100,
  start_date VARCHAR(40),
  end_date VARCHAR(40),
  status ENUM('active', 'scheduled', 'expired', 'inactive') DEFAULT 'active',
  show_in_cart TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  coupon_id VARCHAR(32) NOT NULL,
  order_id VARCHAR(32) NOT NULL,
  redemption_date VARCHAR(40),
  customer_name VARCHAR(120),
  customer_email VARCHAR(160),
  customer_phone VARCHAR(40),
  product_name VARCHAR(200),
  product_img TEXT,
  product_price VARCHAR(40),
  discount_saved VARCHAR(40),
  final_amount VARCHAR(40),
  FOREIGN KEY (coupon_id) REFERENCES coupons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS queries (
  id VARCHAR(32) PRIMARY KEY,
  customer_id VARCHAR(32),
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(160),
  customer_phone VARCHAR(40),
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  date_label VARCHAR(60),
  status ENUM('new', 'in_progress', 'resolved') DEFAULT 'new',
  priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
  category VARCHAR(80) DEFAULT 'General Inquiry',
  order_id VARCHAR(32) DEFAULT '',
  reply TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS query_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  query_id VARCHAR(32) NOT NULL,
  sender ENUM('user', 'admin') NOT NULL,
  text TEXT NOT NULL,
  time_label VARCHAR(40),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (query_id) REFERENCES queries(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS finance_transactions (
  id VARCHAR(32) PRIMARY KEY,
  date_label VARCHAR(40) NOT NULL,
  raw_date DATE NOT NULL,
  type ENUM('Sale', 'Refund', 'Expense', 'Payout') NOT NULL,
  title VARCHAR(255) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  fee DECIMAL(12,2) DEFAULT 0.00,
  net DECIMAL(12,2) NOT NULL,
  status VARCHAR(40) DEFAULT 'completed',
  channel VARCHAR(80) DEFAULT 'UPI / PhonePe',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS khatabook_transactions (
  id VARCHAR(32) PRIMARY KEY,
  date_label VARCHAR(40) NOT NULL,
  raw_date DATE NOT NULL,
  type ENUM('got', 'give') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cms_pages (
  id VARCHAR(32) PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  status ENUM('published', 'draft') DEFAULT 'published',
  updated_at_label VARCHAR(60),
  icon VARCHAR(32) DEFAULT '',
  summary TEXT,
  content LONGTEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(32) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) DEFAULT 'promo',
  target_audience VARCHAR(100) DEFAULT 'All App Users',
  target_route VARCHAR(160) DEFAULT '/shop',
  sent_at VARCHAR(60),
  sent_count INT DEFAULT 0,
  open_rate VARCHAR(20) DEFAULT '0%',
  click_rate VARCHAR(20) DEFAULT '0%',
  status VARCHAR(30) DEFAULT 'sent',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  action VARCHAR(160) NOT NULL,
  actor VARCHAR(120) DEFAULT 'Admin (John Doe)',
  target VARCHAR(160),
  details TEXT,
  category VARCHAR(60) DEFAULT 'system',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS guest_cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guest_id VARCHAR(64) NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  selected_variant VARCHAR(100) DEFAULT '',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_guest_cart (guest_id)
);

CREATE TABLE IF NOT EXISTS guest_wishlist_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guest_id VARCHAR(64) NOT NULL,
  product_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_guest_wish (guest_id, product_id),
  INDEX idx_guest_wish (guest_id)
);
