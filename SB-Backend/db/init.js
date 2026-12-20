const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const pool = require("./pool");
const webSeed = require("./webSeed.json");

function getRelativeDate(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return {
    rawDate: `${yyyy}-${mm}-${dd}`,
    dateLabel: `${dd} ${months[date.getMonth()]}, ${yyyy}`,
  };
}

async function initDatabase() {
  const schemaPath = path.join(__dirname, "..", "schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");
  await pool.query(schemaSql);

  // Check if already seeded
  const [adminRows] = await pool.query("SELECT COUNT(*) AS cnt FROM admins");
  if (adminRows[0].cnt > 0) {
    console.log("Database 'bhatias' already seeded. Skipping seed.");
    return;
  }

  console.log("Seeding 'bhatias' database with unified Website & Admin data...");

  // 1. Admin
  const defaultAdminEmail = process.env.SEED_ADMIN_EMAIL || "admin@admin.com";
  const defaultAdminPassword = process.env.SEED_ADMIN_PASSWORD || "123456";
  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.warn("[Security Warning] Using default seed admin password. Set SEED_ADMIN_PASSWORD in .env and change password before going live.");
  }
  const adminHash = await bcrypt.hash(defaultAdminPassword, 10);
  await pool.query(
    `INSERT INTO admins (name, email, password_hash, role, avatar) VALUES (?, ?, ?, ?, ?)`,
    [
      "John Doe",
      defaultAdminEmail,
      adminHash,
      "Super Admin",
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
    ]
  );

  // 2. Customers
  const customers = [
    ["#CUST-1007", "Sahil Bhatia", "sahil@example.com", "+91 98765 43210", "Noida", "Noida, UP", "10 Sep, 2024", 2, 16509, "active", "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80", "Loyal customer, tech and runner lifestyle products enthusiast."],
    ["#CUST-1001", "Alex Morgan", "alex.m@example.com", "+91 98765 43210", "Mumbai", "Mumbai, MH", "12 Jan, 2024", 14, 142800, "active", "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=150&auto=format&fit=crop&q=80", "VIP customer, prefers express delivery and Apple electronics."],
    ["#CUST-1002", "Sophia Patel", "sophia.patel@gmail.com", "+91 98220 11994", "Bengaluru", "Bengaluru, KA", "04 Feb, 2024", 8, 68400, "active", "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80", "Frequent buyer in Shoes and Electric Product categories."],
    ["#CUST-1003", "Rahul Verma", "rahul.v@outlook.com", "+91 97110 55432", "Delhi", "Delhi, DL", "18 Nov, 2023", 22, 215900, "active", "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80", "High-value repeat client, pays via UPI."],
    ["#CUST-1004", "Elena Rostova", "elena.r@company.io", "+91 96543 88776", "Pune", "Pune, MH", "25 Mar, 2024", 3, 21450, "inactive", "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80", "Account inactive for 90+ days."],
    ["#CUST-1005", "Marcus Chen", "marcus.c@tech.sg", "+91 99881 22334", "Hyderabad", "Hyderabad, TS", "10 Jul, 2024", 5, 44200, "active", "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80", "Always purchases during festive flash sales."],
    ["#CUST-1006", "Pooja Sharma", "pooja.sharma@yahoo.com", "+91 98199 44551", "Chennai", "Chennai, TN", "01 Sep, 2024", 1, 8999, "archived", "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80", "Account archived upon user request."],
  ];

  for (const c of customers) {
    await pool.query(
      `INSERT INTO customers (id, name, email, phone, city, location, joined_date, orders_count, total_spent, status, avatar, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c
    );
  }

  await pool.query(
    `INSERT INTO customer_addresses (customer_id, label, name, address, city, state, pincode, phone, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ["#CUST-1007", "Home", "Sahil Bhatia", "Flat 402, Skyline Residency, Sector 62", "Noida", "Uttar Pradesh", "201301", "+91 98765 43210", 1]
  );

  // 3. Categories & Sub-categories
  const categoryDescriptions = {
    electric: "Headphones, smart devices and gadgets",
    shoes: "Sneakers, athletic shoes, and casual footwear",
    fashion: "T-shirts, hoodies, jackets and sportswear",
    accessories: "Bags, wallets, watches, cases and fast charge cables",
  };
  const categoryCounts = { electric: 420, shoes: 310, fashion: 285, accessories: 145 };

  for (const cat of webSeed.CATEGORIES) {
    if (cat.id === "all") continue;
    const [res] = await pool.query(
      `INSERT INTO categories (web_id, slug, name, icon, description, status, item_count)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [cat.id, cat.slug, cat.name, cat.icon || "📦", categoryDescriptions[cat.id] || "", "active", categoryCounts[cat.id] || 50]
    );
    const catId = res.insertId;
    for (const sub of cat.subCategories || []) {
      await pool.query(
        `INSERT INTO sub_categories (category_id, slug, name) VALUES (?, ?, ?)`,
        [catId, sub.slug, sub.name]
      );
    }
  }
  // Extra Admin Category: Home & Living
  const [homeRes] = await pool.query(
    `INSERT INTO categories (web_id, slug, name, icon, description, status, item_count)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ["home-living", "home-living", "Home & Living", "🛋️", "Modern furniture, smart decor and ambient lighting", "active", 88]
  );
  await pool.query(`INSERT INTO sub_categories (category_id, slug, name) VALUES (?, ?, ?), (?, ?, ?)`, [
    homeRes.insertId, "desk-lights", "Desk Lights",
    homeRes.insertId, "aroma-diffusers", "Aroma Diffusers",
  ]);

  // 4. Products & Reviews (all 20 products)
  for (const p of webSeed.PRODUCTS) {
    const costPrice = Math.round(p.price * 0.78);
    await pool.query(
      `INSERT INTO products (id, name, category, category_slug, sku, cost_price, price, original_price, stock, status, badge, img, rating, reviews_count, description, features, date_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.name,
        p.category,
        p.categorySlug || "",
        p.sku || `#KMI${662200 + p.id}`,
        costPrice,
        p.price,
        p.originalPrice || Math.round(p.price * 1.25),
        p.stock || 25,
        p.status || "active",
        p.badge || "Trending",
        p.img || "",
        p.rating || 4.8,
        p.reviewsCount || (p.reviews ? p.reviews.length : 0),
        p.description || "",
        JSON.stringify(p.features || []),
        "Jan 01, 2024",
      ]
    );

    if (Array.isArray(p.reviews)) {
      for (let i = 0; i < p.reviews.length; i++) {
        const r = p.reviews[i];
        await pool.query(
          `INSERT INTO product_reviews (id, product_id, customer_name, customer_email, rating, review_date, comment)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `rev-${p.id}-${i + 1}`,
            p.id,
            r.user || "Customer",
            `${(r.user || "customer").toLowerCase().replace(/\s+/g, ".")}@example.com`,
            r.rating || 5,
            r.date || "Oct 24, 2026",
            r.comment || "",
          ]
        );
      }
    }
  }

  // 5. Orders (Website + Admin orders)
  const webOrders = [
    {
      id: "#ORD-9821",
      customer_id: "#CUST-1007",
      customer_name: "Sahil Bhatia",
      phone: "+91 98765 43210",
      email: "sahil@example.com",
      items_summary: "Airpods Pro Max 2024 (x1)",
      amount: 7499,
      subtotal: 9999,
      discount: 2500,
      shipping: 0,
      payment_type: "Paid",
      payment_method: "UPI / PhonePe",
      status: "shipped",
      shipping_method: "BlueDart Express",
      tracking_number: "BD99281903IN",
      estimated_delivery: "31 Oct 2026",
      shipping_address: {
        name: "Sahil Bhatia",
        address: "Flat 402, Skyline Residency, Sector 62",
        city: "Noida",
        state: "Uttar Pradesh",
        pincode: "201301",
        phone: "+91 98765 43210",
      },
      order_date: getRelativeDate(2).rawDate,
      time_label: "Yesterday, 02:30 PM",
      rating: 5,
      rating_comment: "The soundstage is breathtaking! Super fast delivery.",
      items: [{ product_id: 1, product_name: "Airpods Pro Max 2024", price: 9999, quantity: 1, img: webSeed.PRODUCTS[0].img }],
    },
    {
      id: "#ORD-9740",
      customer_id: "#CUST-1007",
      customer_name: "Sahil Bhatia",
      phone: "+91 98765 43210",
      email: "sahil@example.com",
      items_summary: "Nike Cyber Carbon Runner (x1)",
      amount: 9010,
      subtotal: 10600,
      discount: 1590,
      shipping: 0,
      payment_type: "Paid",
      payment_method: "Credit Card (Razorpay)",
      status: "delivered",
      shipping_method: "Delhivery Surface",
      tracking_number: "DLH88710283",
      estimated_delivery: "18 Oct 2026",
      shipping_address: {
        name: "Sahil Bhatia",
        address: "Flat 402, Skyline Residency, Sector 62",
        city: "Noida",
        state: "Uttar Pradesh",
        pincode: "201301",
        phone: "+91 98765 43210",
      },
      order_date: getRelativeDate(16).rawDate,
      time_label: "Oct 14, 2026, 11:20 AM",
      rating: 5,
      rating_comment: "Shaved 2 minutes off my 10k! The snap from the carbon plate is real.",
      items: [{ product_id: 2, product_name: "Nike Cyber Carbon Runner", price: 10600, quantity: 1, img: webSeed.PRODUCTS[1].img }],
    },
  ];

  const adminOrders = [
    ["#ORD-9924", "#CUST-1001", "Kabir Malhotra", "+91 98711 55443", "kabir.m@example.com", "MacBook Air M3 (x1)", 114900, "Paid", "UPI (PhonePe)", "new", "", "", getRelativeDate(0).rawDate, "Just now, 03:25 PM", null, ""],
    ["#ORD-9923", "#CUST-1002", "Priyanka Roy", "+91 98310 99887", "priyanka.roy@example.com", "Sony WH-1000XM5 Premium ANC (x1)", 24990, "COD", "Cash on Delivery", "order placed", "Pending Courier Assignment", "TRK-PENDING", getRelativeDate(0).rawDate, "Just now, 03:15 PM", null, ""],
    ["#ORD-9922", "#CUST-1003", "Rohan Kapoor", "+91 98101 22334", "rohan.k@example.com", "Apple Watch Ultra 2 Titanium (x1)", 45900, "Paid", "Credit Card (HDFC)", "order placed", "Pending Courier Assignment", "TRK-PENDING", getRelativeDate(0).rawDate, "Just now, 02:40 PM", null, ""],
    ["#ORD-9921", "#CUST-1002", "Sophia Patel", "+91 98220 11994", "sophia.patel@gmail.com", "Airpods Pro Max 2024 (x1)", 9999, "Paid", "UPI (Google Pay)", "delivered", "Express Delivery (BlueDart)", "BD-98214-IN", getRelativeDate(1).rawDate, "Today, 11:20 AM", 5, "Exceptional audio clarity and lightning fast delivery!"],
    ["#ORD-9920", "#CUST-1005", "Marcus Chen", "+91 99881 22334", "marcus.c@tech.sg", "Nike Cyber Carbon Runner (x2)", 21200, "COD", "Cash on Delivery", "out of delivery", "Delhivery Surface", "DL-44821-X", getRelativeDate(1).rawDate, "Today, 09:45 AM", null, ""],
    ["#ORD-9919", "#CUST-1004", "Elena Rostova", "+91 96543 88776", "elena.r@company.io", "Aer City Tech Pro Backpack 24L (x1)", 14500, "Paid", "Debit Card (ICICI)", "packed", "", "", getRelativeDate(3).rawDate, "3 days ago, 04:15 PM", null, ""],
    ["#ORD-9918", null, "David Kim", "+91 96554 12345", "david@example.com", "Apple Watch Ultra 2 Titanium", 45900, "COD", "Cash on Delivery", "cancel", "Standard Air", "SA-88310-C", getRelativeDate(5).rawDate, "5 days ago", null, ""],
    ["#ORD-9917", null, "Ananya Sharma", "+91 98450 98765", "ananya@example.com", "Adidas Ultraboost Light 24 (x1)", 12499, "COD", "Cash on Delivery", "delivered", "BlueDart Express", "BD-55923-IN", getRelativeDate(6).rawDate, "6 days ago", 5, "Perfect fit and very comfortable during long runs."],
    ["#ORD-9916", null, "Liam Johnson", "+91 99887 65432", "liam@example.com", "Nomad Titanium MagSafe Wireless Charger (x2)", 15998, "Paid", "UPI (Paytm)", "shipped", "FedEx Standard", "FX-30219-B", getRelativeDate(10).rawDate, "10 days ago", null, ""],
    ["#ORD-9915", null, "Pooja Patel", "+91 98199 88776", "pooja@example.com", "Bose QuietComfort 45 Studio", 19990, "COD", "Cash on Delivery", "delivered", "Delhivery Air", "DL-66120-A", getRelativeDate(15).rawDate, "15 days ago", 5, "Active noise cancellation works brilliantly!"],
    ["#ORD-9914", null, "Carlos Mendez", "+91 97654 32109", "carlos@example.com", "Oversized Cyber Heavyweight Hoodie", 4999, "COD", "Cash on Delivery", "order placed", "Ecom Express", "EC-22910-K", getRelativeDate(24).rawDate, "24 days ago", null, ""],
    ["#ORD-9913", null, "Zoe Chen", "+91 98333 44556", "zoe@example.com", "Minimalist Leather Cardholder Wallet (x2)", 4998, "Paid", "Net Banking (SBI)", "return", "Reverse Pickup (BlueDart)", "RP-10029-R", getRelativeDate(42).rawDate, "42 days ago", 3, "Slight shade variance from website image."],
    ["#ORD-9912", null, "Aarav Mehta", "+91 98200 11223", "aarav@example.com", "Anker Prime 240W 4-Port GaN Desktop Charger", 11999, "COD", "Cash on Delivery", "delivered", "DTDC Standard", "DT-77401-M", getRelativeDate(75).rawDate, "75 days ago", 5, "Charges laptop and phone simultaneously at max speed."],
    ["#ORD-9911", null, "Emma Wilson", "+91 99400 55667", "emma@example.com", "Puma Nitro Carbon Speed", 8499, "Paid", "Credit Card (Axis)", "refund", "Refund Processed via Bank", "RF-99412-Z", getRelativeDate(140).rawDate, "140 days ago", 2, "Size was smaller than expected, refunded quickly."],
    ["#ORD-9910", "#CUST-1003", "Rahul Verma", "+91 97110 55432", "rahul.v@outlook.com", "Garmin Fenix 7X Pro Solar Titanium", 69990, "Paid", "UPI (BHIM)", "delivered", "Express Delivery (BlueDart)", "BD-11029-IN", getRelativeDate(220).rawDate, "220 days ago", 5, "Built like a tank and battery lasts weeks!"],
  ];

  for (const o of webOrders) {
    await pool.query(
      `INSERT INTO orders (id, customer_id, customer_name, phone, email, items_summary, amount, subtotal, discount, shipping, payment_type, payment_method, status, shipping_method, tracking_number, estimated_delivery, shipping_address, order_date, time_label, rating, rating_comment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        o.id, o.customer_id, o.customer_name, o.phone, o.email, o.items_summary,
        o.amount, o.subtotal, o.discount, o.shipping, o.payment_type, o.payment_method,
        o.status, o.shipping_method, o.tracking_number, o.estimated_delivery,
        JSON.stringify(o.shipping_address), o.order_date, o.time_label, o.rating, o.rating_comment,
      ]
    );
    for (const item of o.items) {
      await pool.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, img) VALUES (?, ?, ?, ?, ?, ?)`,
        [o.id, item.product_id, item.product_name, item.price, item.quantity, item.img]
      );
    }
  }

  for (const o of adminOrders) {
    await pool.query(
      `INSERT INTO orders (id, customer_id, customer_name, phone, email, items_summary, amount, subtotal, discount, shipping, payment_type, payment_method, status, shipping_method, tracking_number, order_date, time_label, rating, rating_comment)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [o[0], o[1], o[2], o[3], o[4], o[5], o[6], o[6], o[7], o[8], o[9], o[10], o[11], o[12], o[13], o[14], o[15]]
    );
  }

  // 6. Coupons
  const coupons = [
    ["DISC-101", "CYBER25", "Sitewide Launch Discount", "percentage", "25%", 25, 1999, 142, 500, "01 Oct, 2026", "31 Dec, 2026", "active"],
    ["DISC-102", "WELCOME500", "First Order Welcome Voucher", "fixed", "₹500", 500, 2500, 89, 200, "01 Sep, 2026", "31 Dec, 2026", "active"],
    ["DISC-103", "AUDIOFLASH", "Electric Audio Accessories Flash Deal", "percentage", "15%", 15, 4999, 250, 250, "10 Oct, 2026", "20 Oct, 2026", "expired"],
    ["DISC-104", "FREESHIP", "Free Express Shipping Nationwide", "shipping", "Free Ship", 0, 499, 64, 1000, "01 Oct, 2026", "31 Nov, 2026", "active"],
    ["DISC-105", "VIPDIWALI", "Exclusive Festive VIP Tier Privilege", "percentage", "30%", 30, 10000, 0, 100, "01 Nov, 2026", "15 Nov, 2026", "active"],
    ["DISC-106", "FESTIVE15", "15% OFF Sitewide Festive Discount", "percentage", "15%", 15, 999, 88, 500, "15 Oct, 2026", "30 Nov, 2026", "active"],
    ["DISC-107", "FLAT500", "Flat ₹500 OFF on Orders above ₹2,999", "fixed", "₹500", 500, 2999, 64, 300, "01 Oct, 2026", "31 Dec, 2026", "active"],
  ];

  for (const cp of coupons) {
    await pool.query(
      `INSERT INTO coupons (id, code, title, type, value_label, discount_value, min_purchase, usage_count, usage_limit, start_date, end_date, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      cp
    );
  }

  await pool.query(
    `INSERT INTO coupon_redemptions (coupon_id, order_id, redemption_date, customer_name, customer_email, customer_phone, product_name, product_img, product_price, discount_saved, final_amount)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ["DISC-101", "#ORD-9821", "28 Oct, 2026", "Sahil Bhatia", "sahil@example.com", "+91 98765 43210", "Airpods Pro Max 2024", "🎧", "₹9,999", "₹2,500", "₹7,499"]
  );

  // 7. Queries & Messages
  const queries = [
    ["#QRY-108", "#CUST-1007", "Sahil Bhatia", "sahil@example.com", "+91 98765 43210", "Fast delivery ETA query for Airpods Pro Max order #ORD-9821", "Hi support team, I placed order #ORD-9821 yesterday for Airpods Pro Max. Could you please confirm if express dispatch has been initiated and when I can expect delivery in Noida?", "Yesterday, 10:30 AM", "resolved", "medium", "Shipping & Tracking", "#ORD-9821", "Hello Sahil! Your order has been packed and handed over to BlueDart Express with tracking number BD99281903IN. Expected delivery is tomorrow before 5:00 PM."],
    ["#QRY-105", "#CUST-1007", "Sahil Bhatia", "sahil@example.com", "+91 98765 43210", "Size replacement query regarding Nike Cyber Carbon Runner shoes", "I received UK 9 for Nike Cyber Carbon Runner, but I would like to exchange it for UK 10 for better running comfort. Is replacement pickup available at my address?", "24 Nov, 03:15 PM", "resolved", "high", "Return / Exchange", "#ORD-9740", "Certainly! We have initiated reverse pickup for UK 9. Once collected, UK 10 will be dispatched automatically at no extra charge. Replacement ticket marked as resolved."],
    ["#QRY-102", "#CUST-1007", "Sahil Bhatia", "sahil@example.com", "+91 98765 43210", "Payment invoice download clarification for tax filing", "Could you send the GST tax invoice copy for my previous headphone purchase? I need it for business expense filing.", "20 Nov, 02:10 PM", "resolved", "low", "Billing & Invoice", "#ORD-9821", "We have sent the signed GST tax invoice PDF directly to your registered email sahil@example.com. You can also view it anytime inside your Orders section."],
    ["#QRY-1042", null, "Rohan Khanna", "rohan.khanna@gmail.com", "+91 98450 12345", "Return & Exchange timeline for Shoes", "Hi, I received my Puma Nitro Carbon Shoes (Order #ORD-9924) yesterday. The size is slightly tight. Can I request an exchange for UK 10?", "Today, 10:45 AM", "new", "high", "Return / Exchange", "#ORD-9924", ""],
    ["#QRY-1041", "#CUST-1002", "Sneha Patel", "sneha.patel@acme.org", "+91 98112 99887", "Bulk corporate order inquiry for Audio products", "Need quotation for 25 units of Sony WH-1000XM5 and GST invoice for our corporate gift hamper. What is the best wholesale price?", "Yesterday, 03:20 PM", "in_progress", "urgent", "Wholesale Inquiry", "", "Shared with B2B sales team. Proposal draft sent."],
    ["#QRY-1040", null, "Aditya Roy", "aditya.roy@yahoo.in", "+91 97110 88990", "Payment debited but order confirmation pending", "My UPI payment of ₹12,499 for Adidas Ultraboost was deducted, but the order page still shows pending payment.", "2 days ago", "new", "urgent", "Payment Issue", "#ORD-9918", ""],
  ];

  for (const q of queries) {
    await pool.query(
      `INSERT INTO queries (id, customer_id, customer_name, customer_email, customer_phone, subject, message, date_label, status, priority, category, order_id, reply)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      q
    );
    await pool.query(
      `INSERT INTO query_messages (query_id, sender, text, time_label) VALUES (?, 'user', ?, ?)`,
      [q[0], q[6], q[7]]
    );
    if (q[12]) {
      await pool.query(
        `INSERT INTO query_messages (query_id, sender, text, time_label) VALUES (?, 'admin', ?, '11:15 AM')`,
        [q[0], q[12]]
      );
    }
  }

  // 8. Finance Transactions
  const finTxns = [
    ["TXN-9025", 0, "Sale", "Order #ORD-9924 - MacBook Air M3", 114900, -2298, 112602, "completed", "UPI / PhonePe"],
    ["TXN-9024", 1, "Sale", "Order #ORD-9921 - Airpods Pro Max 2024", 9999, -200, 9799, "completed", "UPI / Google Pay"],
    ["TXN-9023", 2, "Expense", "Server Infrastructure Cloud Invoice", -12200, 0, -12200, "completed", "Net Banking"],
    ["TXN-9022", 3, "Payout", "Stripe Automated Bank Settlement", 145200, 0, 145200, "completed", "Bank Transfer"],
    ["TXN-9021", 4, "Sale", "Order #ORD-9821 - Airpods Pro Max 2024", 7499, -150, 7349, "completed", "UPI / PhonePe"],
    ["TXN-9020", 5, "Refund", "Order #ORD-9918 - Partial return", -2499, 0, -2499, "completed", "Credit Card"],
    ["TXN-9019", 6, "Sale", "Order #ORD-9917 - Adidas Ultraboost Light 24", 12499, -250, 12249, "completed", "Cash on Delivery (COD)"],
    ["TXN-9018", 8, "Expense", "BlueDart Logistics Shipping Invoice", -14800, -296, -15096, "pending", "Net Banking"],
    ["TXN-9017", 10, "Sale", "Order #ORD-9916 - Nomad MagSafe Charger", 15998, -320, 15678, "completed", "Credit Card"],
    ["TXN-9016", 16, "Sale", "Order #ORD-9740 - Nike Cyber Carbon Runner", 9010, -180, 8830, "completed", "Credit Card (Razorpay)"],
    ["TXN-9015", 20, "Sale", "Order #ORD-9915 - Bose QuietComfort 45", 19990, -400, 19590, "completed", "Cash on Delivery (COD)"],
    ["TXN-9014", 45, "Sale", "Order #ORD-9913 - Leather Cardholder Wallet", 4998, -100, 4898, "completed", "Net Banking"],
    ["TXN-9013", 75, "Sale", "Order #ORD-9912 - Anker Prime 240W Charger", 11999, -240, 11759, "completed", "Cash on Delivery (COD)"],
    ["TXN-9012", 220, "Sale", "Order #ORD-9910 - Garmin Fenix 7X Pro", 69990, -1400, 68590, "completed", "UPI (BHIM)"],
  ];

  for (const ft of finTxns) {
    const d = getRelativeDate(ft[1]);
    await pool.query(
      `INSERT INTO finance_transactions (id, date_label, raw_date, type, title, amount, fee, net, status, channel)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [ft[0], d.dateLabel, d.rawDate, ft[2], ft[3], ft[4], ft[5], ft[6], ft[7], ft[8]]
    );
  }

  // 9. Khatabook Transactions
  const kbTxns = [
    ["KB-101", 0, "got", 25000, "Advance payment for Diwali electronics order"],
    ["KB-102", 1, "give", 8500, "Warehouse shipping & freight charges invoice"],
    ["KB-103", 2, "got", 14200, "Wholesale retail accessories batch settlement"],
    ["KB-104", 4, "give", 12000, "Server hosting & cloud security renewal"],
    ["KB-105", 5, "got", 32000, "Bulk monitors dispatch receipt"],
    ["KB-106", 6, "give", 4500, "Corrugated boxes & packing labels supply"],
    ["KB-107", 10, "got", 48500, "Smartwatches distributor supply clearance"],
    ["KB-108", 16, "give", 18000, "Monthly warehouse depot lease agreement"],
    ["KB-109", 28, "give", 9800, "Marketing collateral prints and festival standees"],
    ["KB-110", 73, "got", 65000, "Bulk Bluetooth earbuds regional supply consignment"],
    ["KB-111", 112, "give", 35000, "Annual courier fleet retainer advance lock"],
    ["KB-112", 199, "give", 54000, "Enterprise ERP software cloud multi-seat renewal"],
  ];

  for (const kb of kbTxns) {
    const d = getRelativeDate(kb[1]);
    await pool.query(
      `INSERT INTO khatabook_transactions (id, date_label, raw_date, type, amount, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [kb[0], d.dateLabel, d.rawDate, kb[2], kb[3], kb[4]]
    );
  }

  // 10. CMS Pages
  const cmsPages = [
    ["PAGE-1", "Terms and Conditions", "terms-and-conditions", "published", "Today, 12:45 PM", "⚖️", "Complete legal agreement covering user rights, order policies, warranty, intellectual property, and service terms.", "# Terms and Conditions\n\nWelcome to **SB (Sound & Beyond)**. By browsing, accessing, or purchasing from our website and services, you agree to be bound by these Terms and Conditions."],
    ["PAGE-2", "Privacy Policy", "privacy-policy", "published", "Today, 12:40 PM", "🛡️", "Clear data collection, storage security, GDPR & CCPA privacy protection guidelines and user cookie preferences.", "# Privacy Policy\n\nAt **SB**, your privacy is of utmost importance to us. We collect only the details required to fulfill your orders and provide customer support."],
    ["PAGE-3", "About Us", "about-us", "published", "Today, 12:35 PM", "✨", "The story of SB — crafting futuristic acoustic technology, high-performance footwear, and minimalist lifestyle essentials.", "# About SB\n\nFounded with a vision to merge precision engineering with cyber-minimalist aesthetics, **SB** delivers flagship audio, footwear, and everyday gear."],
  ];

  for (const pg of cmsPages) {
    await pool.query(
      `INSERT INTO cms_pages (id, title, slug, status, updated_at_label, icon, summary, content)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      pg
    );
  }

  // 11. Notifications
  const notifs = [
    ["NOTIF-101", "Flash Deal Alert: 30% OFF Audio", "Grab premium headphones and earphones at flat 30% off with promo code CYBER25. Ends tonight at midnight.", "promo", "All App Users", "/shop?category=electric", "Today, 11:30 AM", 3240, "68.4%", "24.1%", "sent"],
    ["NOTIF-102", "Festive Weekend Dispatch Notice", "All express orders placed before 3 PM will be dispatched on the same day. Happy celebrations!", "info", "Active Buyers", "/orders", "Yesterday, 05:15 PM", 1850, "74.2%", "18.9%", "sent"],
    ["NOTIF-103", "VIP Early Access: New Sneaker Drop", "Nike Cyber Carbon Runner Edition is now live for VIP tier shoppers before public launch.", "promo", "VIP Tier", "/shop?category=shoes", "3 days ago", 420, "89.0%", "54.1%", "sent"],
  ];

  for (const n of notifs) {
    await pool.query(
      `INSERT INTO notifications (id, title, message, type, target_audience, target_route, sent_at, sent_count, open_rate, click_rate, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      n
    );
  }

  // 12. Activity Logs
  await pool.query(
    `INSERT INTO activity_logs (action, actor, target, details, category) VALUES
     ('Database Initialized', 'System', 'bhatias MySQL', 'Seeded 20 products, 7 customers, 17 orders, 7 coupons, and 6 queries', 'system'),
     ('Order Dispatched', 'Admin (John Doe)', '#ORD-9821', 'Assigned BlueDart Express tracking BD99281903IN', 'orders'),
     ('Coupon Activated', 'Admin (John Doe)', 'CYBER25', 'Sitewide 25% discount active for checkout', 'discounts')`
  );

  console.log("Database 'bhatias' seeded successfully!");
}

if (require.main === module) {
  initDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("DB init failed:", err);
      process.exit(1);
    });
}

module.exports = initDatabase;
