// src/data/storeData.js
// Centralized mock data matching SB Admin Panel products, categories, coupons, and initial orders

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
];

export const CATEGORIES = [
  {
    id: "all",
    name: "All Products",
    icon: "✨",
    slug: "all"
  },
  {
    id: "electric",
    name: "Electric Product",
    icon: "⚡",
    slug: "electric-product",
    subCategories: [
      { id: "headphones", name: "Headphones & Earbuds", slug: "headphones" },
      { id: "smartwatches", name: "Smartwatches & Wearables", slug: "smartwatches" },
      { id: "chargers", name: "Wireless Chargers & Power", slug: "chargers" },
      { id: "audio", name: "Speakers & Soundbars", slug: "audio" }
    ]
  },
  {
    id: "shoes",
    name: "Shoes Product",
    icon: "👟",
    slug: "shoes-product",
    subCategories: [
      { id: "running", name: "Running & Athletic", slug: "running" },
      { id: "sneakers", name: "Lifestyle Sneakers", slug: "sneakers" },
      { id: "casual-shoes", name: "Casual & Slip-ons", slug: "casual-shoes" }
    ]
  },
  {
    id: "fashion",
    name: "Fashion & Style",
    icon: "👔",
    slug: "fashion-product",
    subCategories: [
      { id: "hoodies", name: "Hoodies & Jackets", slug: "hoodies" },
      { id: "tshirts", name: "T-Shirts & Polos", slug: "tshirts" },
      { id: "trackpants", name: "Trackpants & Joggers", slug: "trackpants" }
    ]
  },
  {
    id: "accessories",
    name: "Accessories",
    icon: "🎧",
    slug: "accessories",
    subCategories: [
      { id: "cases", name: "Cases & Protectors", slug: "cases" },
      { id: "bags", name: "Backpacks & Pouches", slug: "bags" },
      { id: "cables", name: "Fast Charge Cables", slug: "cables" }
    ]
  },
];

export const PRODUCTS = [
  {
    id: 1,
    name: "Airpods Pro Max 2024",
    category: "Electric Product",
    categorySlug: "electric",
    sku: "#KMI662211",
    price: 9999,
    originalPrice: 12999,
    stock: 28,
    status: "active",
    badge: "Trending",
    img: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=80",
    rating: 4.8,
    reviewsCount: 142,
    description: "Experience ultra-crisp spatial audio with active noise cancellation, adaptive transparency mode, and 30-hour battery life crafted with titanium accents.",
    features: [
      "Industry-leading Active Noise Cancellation",
      "Dynamic Head-Tracking Spatial Audio",
      "MagSafe Fast Charging (5 mins = 2 hrs playback)",
      "Sweat and water resistance IPX4"
    ],
    reviews: [
      { id: "r1", user: "Vikram Rathore", rating: 5, date: "24 Oct 2026", comment: "The soundstage is breathtaking! Beats any over-ear headphones I've tested." },
      { id: "r2", user: "Priya Sharma", rating: 5, date: "20 Oct 2026", comment: "Super comfy headband and the mic clarity on calls is unmatched." },
    ]
  },
  {
    id: 2,
    name: "Nike Cyber Carbon Runner",
    category: "Shoes Product",
    categorySlug: "shoes",
    sku: "#KMI662222",
    price: 10600,
    originalPrice: 14500,
    stock: 18,
    status: "active",
    badge: "Best Seller",
    img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 96,
    description: "High-performance carbon plate propulsion with breathable engineered mesh and dual-density ZoomX foam for marathon pace efficiency.",
    features: [
      "Full-length carbon fiber propulsion plate",
      "Ultra-lightweight Flyknit upper",
      "High abrasion Continental rubber outsole",
      "Energy return efficiency up to 85%"
    ],
    reviews: [
      { id: "r3", user: "Rohan Khanna", rating: 5, date: "22 Oct 2026", comment: "Shaved 2 minutes off my 10k! The snap from the carbon plate is real." },
      { id: "r4", user: "Ananya Roy", rating: 4, date: "15 Oct 2026", comment: "Great colorway and grip, looks stunning in person." },
    ]
  },
  {
    id: 3,
    name: "Apple Watch Ultra 2 Titanium",
    category: "Electric Product",
    categorySlug: "electric",
    sku: "#KMI662255",
    price: 45900,
    originalPrice: 48000,
    stock: 12,
    status: "active",
    badge: "Premium Flagship",
    img: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 228,
    description: "Aerospace-grade titanium 49mm chassis, 3000-nit ultra-bright OLED display, precision dual-frequency GPS, and up to 72 hours of low-power mode.",
    features: [
      "Rugged 49mm Titanium case with sapphire crystal",
      "Water resistant to 100 meters with depth gauge",
      "Customizable Action Button for instant workouts",
      "Emergency siren audible up to 180 meters"
    ],
    reviews: [
      { id: "r5", user: "Gaurav Sen", rating: 5, date: "23 Oct 2026", comment: "Titanium case is bulletproof. Ultra-bright in direct sunlight." },
      { id: "r6", user: "Pooja Reddy", rating: 5, date: "16 Oct 2026", comment: "Accurate GPS and multi-day battery life for trekking." }
    ]
  },
  {
    id: 4,
    name: "Adidas Ultraboost Light 24",
    category: "Shoes Product",
    categorySlug: "shoes",
    sku: "#KMI662277",
    price: 12499,
    originalPrice: 13999,
    stock: 15,
    status: "active",
    badge: "Popular",
    img: "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&auto=format&fit=crop&q=80",
    rating: 4.6,
    reviewsCount: 76,
    description: "30% lighter Boost capsule material engineered with Linear Energy Push system for boundless all-day energy and effortless stride transition.",
    features: [
      "Light Boost midsole innovation",
      "Primeknit+ textile upper snug fit",
      "Continental™ Better Rubber traction",
      "Eco-conscious recycled yarn elements"
    ],
    reviews: [
      { id: "r7", user: "Sameer Khan", rating: 5, date: "14 Oct 2026", comment: "Foot fatigue is gone after 12,000 steps. Daily driver!" }
    ]
  },
  {
    id: 5,
    name: "Bose QuietComfort 45 Studio",
    category: "Electric Product",
    categorySlug: "electric",
    sku: "#KMI662288",
    price: 19990,
    originalPrice: 24900,
    stock: 22,
    status: "active",
    badge: "Top Rated",
    img: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
    rating: 4.7,
    reviewsCount: 165,
    description: "Iconic quiet comfort acoustic noise cancelling with plush synthetic leather cushions, TriPort acoustic headphone structure, and 24-hr wireless life.",
    features: [
      "TriPort acoustic architecture with high fidelity EQ",
      "Quiet and Aware modes with quick toggle switch",
      "Up to 24 hours of listening per charge",
      "Impact-resistant glass-filled nylon headband"
    ],
    reviews: [
      { id: "r8", user: "Aditya Roy", rating: 5, date: "21 Oct 2026", comment: "Best ANC for long flights and cafe work. Weightless on ears." }
    ]
  },
  {
    id: 6,
    name: "Sony WH-1000XM5 Premium ANC",
    category: "Electric Product",
    categorySlug: "electric",
    sku: "#KMI662299",
    price: 29990,
    originalPrice: 34990,
    stock: 14,
    status: "active",
    badge: "Audiophile Pick",
    img: "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 310,
    description: "Two processors controlling 8 microphones for unprecedented noise cancellation. Auto NC optimizer with specially designed 30mm carbon driver.",
    features: [
      "Dual processors and 8 microphones for flawless silence",
      "Precise Voice Pickup technology with 4 beamforming mics",
      "Multipoint connection pairing 2 devices seamlessly",
      "Speak-to-Chat auto pause functionality"
    ],
    reviews: [
      { id: "r9", user: "Karan Mehta", rating: 5, date: "18 Oct 2026", comment: "Absolute masterpiece. Calls in noisy streets sound crystal clear." }
    ]
  },
  {
    id: 7,
    name: "Puma Nitro Carbon Speed",
    category: "Shoes Product",
    categorySlug: "shoes",
    sku: "#KMI662244",
    price: 8499,
    originalPrice: 11000,
    stock: 8,
    status: "active",
    badge: "Sale -23%",
    img: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&auto=format&fit=crop&q=80",
    rating: 4.5,
    reviewsCount: 54,
    description: "Engineered with nitrogen-infused foam tech offering explosive responsiveness in a featherlight silhouette tailored for fast intervals.",
    features: [
      "NITRO FOAM nitrogen-injected cushioning",
      "INNOPLATE carbon composite propulsion blade",
      "PUMAGRIP all-weather high traction compound",
      "Reflective accents for low-light night running"
    ],
    reviews: [
      { id: "r10", user: "Harsh Vardhan", rating: 4, date: "18 Oct 2026", comment: "Carbon plate provides serious bounce during sprint workouts." }
    ]
  },
  {
    id: 8,
    name: "Minimalist Leather Cardholder Wallet",
    category: "Fashion & Style",
    categorySlug: "fashion",
    sku: "#KMI662300",
    price: 1899,
    originalPrice: 2499,
    stock: 35,
    status: "active",
    badge: "Crafted",
    img: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop&q=80",
    rating: 4.8,
    reviewsCount: 88,
    description: "Full-grain vegetable tanned Italian leather featuring RFID blocking inner lining, quick-draw card access, and magnetic cash clip.",
    features: [
      "100% Genuine Full-grain Italian Leather",
      "Certified RFID protection against digital skimming",
      "Holds up to 8 cards and 15 banknotes effortlessly",
      "Hand-stitched perimeter with burnished edges"
    ],
    reviews: [
      { id: "r11", user: "Nitin Gadhavi", rating: 5, date: "11 Oct 2026", comment: "Fits in the front pocket without any bulk. Leather smells amazing!" }
    ]
  },
  {
    id: 9,
    name: "JBL Flip 6 Waterproof Bluetooth Speaker",
    category: "Electric Product",
    categorySlug: "electric",
    subCategory: "audio",
    sku: "#KMI662311",
    price: 8999,
    originalPrice: 11999,
    stock: 45,
    status: "active",
    badge: "Hot Deal",
    img: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&auto=format&fit=crop&q=80",
    rating: 4.8,
    reviewsCount: 194,
    description: "Bold audio for every adventure. 2-way speaker system engineered for loud, crystal-clear, powerful bass with 12 hours of playtime and IP67 waterproof design.",
    features: ["IP67 Waterproof & Dustproof", "12 Hours Battery Playtime", "PartyBoost multi-speaker pairing", "USB-C fast charging"]
  },
  {
    id: 10,
    name: "Air Jordan 1 Retro High Cyber",
    category: "Shoes Product",
    categorySlug: "shoes",
    subCategory: "sneakers",
    sku: "#KMI662322",
    price: 16999,
    originalPrice: 19999,
    stock: 14,
    status: "active",
    badge: "Iconic",
    img: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 340,
    description: "Timeless court silhouette upgraded with premium full-grain leather, encapsulated Air-Sole cushioning, and durable rubber cupsole with pivot circle.",
    features: ["Genuine leather construction", "Encapsulated Air-Sole unit in heel", "High-top padded ankle support", "Solid rubber outsole for traction"]
  },
  {
    id: 11,
    name: "Oversized Cyber Heavyweight Hoodie",
    category: "Fashion & Style",
    categorySlug: "fashion",
    subCategory: "hoodies",
    sku: "#KMI662333",
    price: 3499,
    originalPrice: 4999,
    stock: 50,
    status: "active",
    badge: "Streetwear",
    img: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80",
    rating: 4.7,
    reviewsCount: 112,
    description: "450 GSM luxury brushed cotton fleece engineered with double-lined hood, dropped shoulders, and pre-shrunk anti-pilling fabric finish.",
    features: ["450 GSM Heavyweight Terry Cotton", "Kangaroo front hand warmer pocket", "Seamless ribbed cuffs and hem", "Relaxed boxy silhouette fit"]
  },
  {
    id: 12,
    name: "Nomad Titanium MagSafe Wireless Charger",
    category: "Electric Product",
    categorySlug: "electric",
    subCategory: "chargers",
    sku: "#KMI662344",
    price: 4999,
    originalPrice: 6499,
    stock: 30,
    status: "active",
    badge: "Fast Charge",
    img: "https://images.unsplash.com/photo-1622445262464-84b1456045b6?w=800&auto=format&fit=crop&q=80",
    rating: 4.8,
    reviewsCount: 82,
    description: "Precision CNC-machined matte aluminum base with premium glass charging surface. Fast 15W wireless charging compatible with MagSafe iPhones and Qi earbuds.",
    features: ["15W Qi2/MagSafe Fast Charging", "Weighted solid zinc base (stays put)", "Braided 2m nylon USB-C power cord", "Smart thermal heat dissipation"]
  },
  {
    id: 13,
    name: "Aer City Tech Pro Backpack 24L",
    category: "Accessories",
    categorySlug: "accessories",
    subCategory: "bags",
    sku: "#KMI662355",
    price: 7999,
    originalPrice: 9999,
    stock: 20,
    status: "active",
    badge: "Tech Essential",
    img: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 140,
    description: "Everyday carry backpack engineered with 1680D Cordura ballistic nylon, dedicated 16-inch padded laptop sleeve, waterproof YKK zippers, and luggage pass-through.",
    features: ["1680D Cordura® Ballistic Nylon", "Suspended 16-inch laptop pocket", "Ergonomic breathable back panel", "Quick-access magnetic top pocket"]
  },
  {
    id: 14,
    name: "Asics Gel-Kayano 30 Stability Runner",
    category: "Shoes Product",
    categorySlug: "shoes",
    subCategory: "running",
    sku: "#KMI662366",
    price: 13999,
    originalPrice: 15999,
    stock: 16,
    status: "active",
    badge: "Marathon Pro",
    img: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
    rating: 4.8,
    reviewsCount: 124,
    description: "Revolutionary 4D GUIDANCE SYSTEM provides adaptive stability for overpronation runners with ultra-plush PureGEL cushioning and FF BLAST PLUS ECO foam.",
    features: ["4D Guidance Adaptive Stability System", "PureGEL rearfoot cushioning technology", "FF BLAST PLUS ECO lightweight bounce", "Engineered stretch knit upper"]
  },
  {
    id: 15,
    name: "Bose SoundLink Revolve+ II 360°",
    category: "Electric Product",
    categorySlug: "electric",
    subCategory: "audio",
    sku: "#KMI662377",
    price: 24500,
    originalPrice: 28900,
    stock: 15,
    status: "active",
    badge: "360° Sound",
    img: "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 215,
    description: "Deep, jaw-dropping 360-degree acoustic performance in every direction with flexible fabric handle, built-in microphone for speakerphone calls, and 17 hours playtime.",
    features: ["Seamless aluminum body IP55 water resistant", "17 hours rechargeable battery life", "Voice prompt Bluetooth pairing", "Bose SimpleSync speaker pairing"]
  },
  {
    id: 16,
    name: "Cyberpunk Tactical Cargo Trackpants",
    category: "Fashion & Style",
    categorySlug: "fashion",
    subCategory: "trackpants",
    sku: "#KMI662388",
    price: 2899,
    originalPrice: 3999,
    stock: 40,
    status: "active",
    badge: "Trending",
    img: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80",
    rating: 4.6,
    reviewsCount: 78,
    description: "Water-resistant matte ripstop fabric with 6 tactical snap utility pockets, adjustable ankle bungee toggles, and reinforced mobility gusset.",
    features: ["DWR coated ripstop fabric", "6 modular storage cargo pockets", "Elastic drawstring waist with quick-clip", "Tapered ankle bungee cuffs"]
  },
  {
    id: 17,
    name: "Spigen Ultra Hybrid Carbon Armor Case",
    category: "Accessories",
    categorySlug: "accessories",
    subCategory: "cases",
    sku: "#KMI662399",
    price: 1499,
    originalPrice: 1999,
    stock: 80,
    status: "active",
    badge: "Best Seller",
    img: "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=800&auto=format&fit=crop&q=80",
    rating: 4.7,
    reviewsCount: 310,
    description: "Mil-grade certified drop protection with Air Cushion Technology in all corners, crystal clear anti-yellowing resin back, and tactile metallic buttons.",
    features: ["Military-grade Air Cushion drop defense", "Anti-yellowing UV resistant clear back", "Raised camera lens & screen bezels", "Full MagSafe magnetic alignment"]
  },
  {
    id: 18,
    name: "Garmin Fenix 7X Pro Solar Titanium",
    category: "Electric Product",
    categorySlug: "electric",
    subCategory: "smartwatches",
    sku: "#KMI662410",
    price: 74990,
    originalPrice: 82990,
    stock: 8,
    status: "active",
    badge: "Ultra Flagship",
    img: "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80",
    rating: 5.0,
    reviewsCount: 65,
    description: "Solar charging Power Glass display offering up to 37 days of battery life in smartwatch mode. Built-in LED flashlight, multi-band GPS with SatIQ technology, and TopoActive maps.",
    features: ["Power Sapphire Solar Charging Lens", "Built-in multi-mode LED flashlight", "Up to 37 days continuous battery life", "Comprehensive heart health & HRV status"]
  },
  {
    id: 19,
    name: "New Balance 9060 Cyber Gray Sneaker",
    category: "Shoes Product",
    categorySlug: "shoes",
    subCategory: "sneakers",
    sku: "#KMI662421",
    price: 14499,
    originalPrice: 16999,
    stock: 22,
    status: "active",
    badge: "Editor's Pick",
    img: "https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&auto=format&fit=crop&q=80",
    rating: 4.8,
    reviewsCount: 92,
    description: "Futuristic sculpted silhouette fusing 99X heritage design with Y2K tech aesthetics. ABZORB and SBS cushioning provide cloud-like support.",
    features: ["Dual-density ABZORB and SBS cushioning", "Sculpted exaggerated wavy midsole", "Breathable mesh upper with pigskin suede", "Diamond pattern traction outsole"]
  },
  {
    id: 20,
    name: "Anker Prime 240W 4-Port GaN Desktop Charger",
    category: "Electric Product",
    categorySlug: "electric",
    subCategory: "chargers",
    sku: "#KMI662432",
    price: 9999,
    originalPrice: 12999,
    stock: 25,
    status: "active",
    badge: "GaN Fast Power",
    img: "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    rating: 4.9,
    reviewsCount: 156,
    description: "Ultra-compact 240W GaN power station. Charge 2 laptops and 2 phones at max speed simultaneously with dynamic ActiveShield 2.0 temperature protection.",
    features: ["Massive 240W total output (140W max single port)", "GaNPrime intelligent power allocation", "ActiveShield 2.0 3M temp checks/day", "Detachable power cord with desktop stand"]
  }
];

// Active coupons matching Admin Panel Discounts
export const ACTIVE_COUPONS = [
  { code: "CYBER25", discount: 0.25, label: "25% OFF on Orders above ₹1,999", minPurchase: 1999 },
  { code: "WELCOME500", discount: 500, isFixed: true, label: "Flat ₹500 OFF on First Order (Min ₹2,500)", minPurchase: 2500 },
  { code: "AUDIOFLASH", discount: 0.15, label: "15% OFF Electric & Audio Flash Deal (Min ₹4,999)", minPurchase: 4999 },
  { code: "VIPDIWALI", discount: 0.30, label: "30% OFF Festive VIP Tier Privilege (Min ₹10,000)", minPurchase: 10000 },
  { code: "FESTIVE15", discount: 0.15, label: "15% OFF Sitewide Festive Discount", minPurchase: 999 },
  { code: "FLAT500", discount: 500, isFixed: true, label: "Flat ₹500 OFF on Orders above ₹2,999", minPurchase: 2999 },
  { code: "FREESHIP", freeShipping: true, label: "Free Express Shipping Nationwide", minPurchase: 499 }
];

export const INITIAL_USER_ORDERS = [
  {
    id: "#ORD-9821",
    date: "28 Oct 2026",
    status: "Shipped",
    statusStep: 3, // 1: Placed, 2: Confirmed, 3: Shipped, 4: Delivered
    carrier: "BlueDart Express",
    trackingNumber: "BD99281903IN",
    estimatedDelivery: "31 Oct 2026",
    paymentMode: "UPI / PhonePe",
    items: [
      {
        id: 1,
        name: "Airpods Pro Max 2024",
        price: 9999,
        quantity: 1,
        img: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=400&auto=format&fit=crop&q=80"
      }
    ],
    subtotal: 9999,
    discount: 2500,
    shipping: 0,
    total: 7499,
    shippingAddress: {
      name: "Sahil Bhatia",
      address: "Flat 402, Skyline Residency, Sector 62",
      city: "Noida",
      state: "Uttar Pradesh",
      pincode: "201301",
      phone: "+91 98765 43210"
    }
  },
  {
    id: "#ORD-9740",
    date: "14 Oct 2026",
    status: "Delivered",
    statusStep: 4,
    carrier: "Delhivery Surface",
    trackingNumber: "DLH88710283",
    estimatedDelivery: "18 Oct 2026",
    paymentMode: "Credit Card (Razorpay)",
    items: [
      {
        id: 2,
        name: "Nike Cyber Carbon Runner",
        price: 10600,
        quantity: 1,
        img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&auto=format&fit=crop&q=80"
      }
    ],
    subtotal: 10600,
    discount: 1590,
    shipping: 0,
    total: 9010,
    shippingAddress: {
      name: "Sahil Bhatia",
      address: "Flat 402, Skyline Residency, Sector 62",
      city: "Noida",
      state: "Uttar Pradesh",
      pincode: "201301",
      phone: "+91 98765 43210"
    }
  }
];

export const INITIAL_USER_QUERIES = [
  {
    id: "#QRY-108",
    name: "Sahil Bhatia",
    email: "sahil@example.com",
    phone: "+91 98765 43210",
    subject: "Fast delivery ETA query for Airpods Pro Max order #ORD-9821",
    status: "Replied by Admin",
    date: "28 Nov 2026",
    messages: [
      {
        sender: "user",
        text: "Hi support team, I placed order #ORD-9821 yesterday for Airpods Pro Max. Could you please confirm if express dispatch has been initiated and when I can expect delivery in Noida?",
        time: "10:30 AM"
      },
      {
        sender: "admin",
        text: "Hello Sahil! Thank you for reaching out. Your order has been packed and handed over to BlueDart Express with tracking number BD92841029IN. Expected delivery is tomorrow before 5:00 PM.",
        time: "11:15 AM"
      }
    ]
  },
  {
    id: "#QRY-105",
    name: "Sahil Bhatia",
    email: "sahil@example.com",
    phone: "+91 98765 43210",
    subject: "Size replacement query regarding Nike Cyber Carbon Runner shoes",
    status: "Resolved",
    date: "24 Nov 2026",
    messages: [
      {
        sender: "user",
        text: "I received UK 9 for Nike Cyber Carbon Runner, but I would like to exchange it for UK 10 for better running comfort. Is replacement pickup available at my address?",
        time: "03:15 PM"
      },
      {
        sender: "admin",
        text: "Certainly! We have initiated reverse pickup for UK 9. Once collected, UK 10 will be dispatched automatically at no extra charge. Replacement ticket marked as resolved.",
        time: "04:00 PM"
      }
    ]
  },
  {
    id: "#QRY-102",
    name: "Sahil Bhatia",
    email: "sahil@example.com",
    phone: "+91 98765 43210",
    subject: "Payment invoice download clarification for tax filing",
    status: "Replied by Admin",
    date: "20 Nov 2026",
    messages: [
      {
        sender: "user",
        text: "Could you send the GST tax invoice copy for my previous headphone purchase? I need it for business expense filing.",
        time: "02:10 PM"
      },
      {
        sender: "admin",
        text: "We have sent the signed GST tax invoice PDF directly to your registered email sahil@example.com. You can also view it anytime inside your Orders section.",
        time: "02:45 PM"
      }
    ]
  }
];
