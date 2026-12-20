// src/context/StoreContext.jsx
import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { PRODUCTS as DEFAULT_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES, ACTIVE_COUPONS, INITIAL_USER_ORDERS, INITIAL_USER_QUERIES } from "../data/storeData";
import { apiFetch, API_BASE } from "../api/client";
import { formatINR } from "../utils/currency";
import { formatDateTimeDDMMYYYY } from "../utils/dateFormat";

const StoreContext = createContext(null);

function normalizeApiOrder(o) {
  return {
    ...o,
    date: o.displayDate || o.date,
    status: o.webStatus || o.status,
    items: Array.isArray(o.orderItems) && o.orderItems.length > 0
      ? o.orderItems
      : Array.isArray(o.items)
        ? o.items
        : [{ id: 1, name: typeof o.items === "string" ? o.items : "Order Item", price: o.numericAmount || 0, quantity: 1, img: DEFAULT_PRODUCTS[0]?.img }],
  };
}

function normalizeApiQuery(q) {
  return {
    ...q,
    status: q.webStatus || q.status,
  };
}

function getOrCreateGuestId() {
  let gid = localStorage.getItem("guest_id") || localStorage.getItem("sb_guest_id");
  if (!gid) {
    gid = `GUEST-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  }
  localStorage.setItem("guest_id", gid);
  localStorage.removeItem("sb_guest_id");
  return gid;
}

export function StoreProvider({ children }) {
  const [guestId] = useState(getOrCreateGuestId);
  const [guestHydrated, setGuestHydrated] = useState(false);
  // Products state (hydrated from live MySQL API, fallback to DEFAULT_PRODUCTS)
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem("sb_products");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length >= DEFAULT_PRODUCTS.length) return parsed;
      } catch (e) { }
    }
    return DEFAULT_PRODUCTS;
  });

  const [productsLoading, setProductsLoading] = useState(true);
  const [couponsList, setCouponsList] = useState(ACTIVE_COUPONS);
  const [cmsPages, setCmsPages] = useState([]);
  const [liveCategories, setLiveCategories] = useState(() => {
    const saved = localStorage.getItem("sb_categories");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) { }
    }
    return DEFAULT_CATEGORIES;
  });

  const refreshStoreCatalog = () => {
    apiFetch("/products")
      .then((data) => {
        if (Array.isArray(data)) {
          const activeProducts = data.filter((p) => p.status === "active" || p.status === "outstock");
          setProducts(activeProducts);
          setCart((prevCart) => {
            let changed = false;
            const nextCart = prevCart.map((item) => {
              const live = activeProducts.find((p) => String(p.id) === String(item?.product?.id));
              if (!live) return item;
              const prevH = JSON.stringify(item.product?.highlights || []);
              const nextH = JSON.stringify(live.highlights || []);
              const needsImg = !item.product?.img && live.img;
              if (prevH !== nextH || needsImg) {
                changed = true;
                return {
                  ...item,
                  product: {
                    ...item.product,
                    highlights: live.highlights || [],
                    ...(needsImg ? { img: live.img } : {}),
                  },
                };
              }
              return item;
            });
            return changed ? nextCart : prevCart;
          });
        }
      })
      .catch(() => { })
      .finally(() => setProductsLoading(false));

    apiFetch("/coupons")
      .then((data) => {
        if (Array.isArray(data)) {
          setCouponsList(data.filter((c) => c.status === "active"));
        }
      })
      .catch(() => { });
  };

  const refreshOrders = () => {
    const savedUserRaw = localStorage.getItem("sb_user");
    if (!savedUserRaw) return Promise.resolve();
    try {
      const u = JSON.parse(savedUserRaw);
      if (u && (u.id || u.phone || u.email)) {
        const qParam = `customerId=${encodeURIComponent(u.id || "")}&phone=${encodeURIComponent(u.phone || "")}&email=${encodeURIComponent(u.email || "")}`;
        return apiFetch(`/orders?${qParam}`)
          .then((ordData) => {
            if (Array.isArray(ordData)) {
              setOrders(ordData.map(normalizeApiOrder));
            }
          })
          .catch(() => { });
      }
    } catch (e) { }
    return Promise.resolve();
  };

  useEffect(() => {
    refreshStoreCatalog();

    const handleFocus = () => {
      refreshStoreCatalog();
      refreshOrders();
    };
    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        handleFocus();
      }
    };
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    apiFetch("/categories")
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const activeFormatted = data
            .filter((c) => c.status === "active")
            .map((c) => ({
              id: c.webId || c.slug,
              name: c.name,
              icon: c.icon || "📦",
              slug: c.slug,
              subCategories: c.subCategoryObjects || (c.subCategories || []).map((s) => ({
                id: String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                name: s,
                slug: String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
              })),
            }));
          const nextCats = [{ id: "all", name: "All Products", icon: "✨", slug: "all" }, ...activeFormatted];
          setLiveCategories(nextCats);
          localStorage.setItem("sb_categories", JSON.stringify(nextCats));
        }
      })
      .catch(() => { });

    apiFetch("/cms")
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCmsPages(data);
        }
      })
      .catch(() => { });

    // If user already logged in, refresh their live orders and queries from MySQL
    const savedUserRaw = localStorage.getItem("sb_user");
    if (savedUserRaw) {
      try {
        const u = JSON.parse(savedUserRaw);
        if (u && (u.id || u.phone || u.email)) {
          const qParam = `customerId=${encodeURIComponent(u.id || "")}&phone=${encodeURIComponent(u.phone || "")}&email=${encodeURIComponent(u.email || "")}`;
          apiFetch(`/orders?${qParam}`)
            .then((ordData) => Array.isArray(ordData) && setOrders(ordData.map(normalizeApiOrder)))
            .catch(() => { });
          apiFetch(`/queries?${qParam}`)
            .then((qData) => Array.isArray(qData) && setQueries(qData.map(normalizeApiQuery)))
            .catch(() => { });
        }
      } catch (e) { }
      setGuestHydrated(true);
    } else {
      // Guest user: hydrate cart, wishlist, and queries from MySQL by persistent guestId
      apiFetch(`/guest/${encodeURIComponent(guestId)}`)
        .then((gData) => {
          if (gData) {
            if (Array.isArray(gData.cart) && gData.cart.length > 0) setCart(gData.cart);
            if (Array.isArray(gData.wishlist) && gData.wishlist.length > 0) setWishlist(gData.wishlist);
            if (Array.isArray(gData.queries) && gData.queries.length > 0) setQueries(gData.queries);
          }
        })
        .catch(() => { })
        .finally(() => setGuestHydrated(true));
    }

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [guestId]);

  // Cart state: empty by default unless user manually adds items
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem("sb_cart");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => item && item.product && item.product.id);
        }
      } catch (e) { }
    }
    return [];
  });

  // Wishlist state: empty by default unless user manually adds items
  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem("sb_wishlist");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => item && item.product && item.product.id);
        }
      } catch (e) { }
    }
    return [];
  });

  // Applied Coupon state
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // Helper: deduplicate addresses & guarantee strictly ONE isDefault = true
  const dedupeAddresses = (list) => {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const unique = [];
    for (const a of list) {
      if (!a) continue;
      const key = [
        String(a.address || "").trim().toLowerCase(),
        String(a.city || "").trim().toLowerCase(),
        String(a.state || "").trim().toLowerCase(),
        String(a.pincode || "").trim(),
      ].join("|");
      if (!key.replace(/\|/g, "") || seen.has(key)) continue;
      seen.add(key);
      unique.push(a);
    }
    let hasDefault = false;
    const normalized = unique.map((a) => {
      if (a.isDefault && !hasDefault) {
        hasDefault = true;
        return { ...a, isDefault: true };
      }
      return { ...a, isDefault: false };
    });
    if (!hasDefault && normalized.length > 0) {
      normalized[0].isDefault = true;
    }
    return normalized;
  };

  // User Profile State: null if logged out, or user object (auto-dedupes stale cached addresses)
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("sb_user");
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.addresses)) {
        const cleaned = dedupeAddresses(parsed.addresses);
        if (cleaned.length !== parsed.addresses.length || cleaned.some((a, i) => a.isDefault !== parsed.addresses[i]?.isDefault)) {
          const next = { ...parsed, addresses: cleaned };
          localStorage.setItem("sb_user", JSON.stringify(next));
          return next;
        }
      }
      return parsed;
    } catch {
      return null;
    }
  });

  // User Orders state: empty by default unless user logs in or places an order
  const [orders, setOrders] = useState(() => {
    const savedUser = localStorage.getItem("sb_user");
    if (!savedUser) return [];
    const saved = localStorage.getItem("sb_orders");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const normalized = parsed.map(o => ({
          ...o,
          id: o.id.startsWith("SB-ORD-") ? o.id.replace("SB-ORD-", "#ORD-") : o.id
        }));
        return normalized;
      } catch (e) { }
    }
    return [];
  });

  // User Queries state: empty by default unless user logs in or manually submits a query
  const [queries, setQueries] = useState(() => {
    const savedUser = localStorage.getItem("sb_user");
    if (!savedUser) {
      localStorage.removeItem("sb_queries");
      return [];
    }
    const saved = localStorage.getItem("sb_queries");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((q) => ({
            ...q,
            id: q.id.startsWith("QRY-") ? "#" + q.id : q.id
          }));
        }
      } catch (e) { }
    }
    return [];
  });

  // Toast notifications state
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type, id: Date.now() });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Login with phone number (syncs with MySQL customers, orders, and queries)
  const loginWithPhone = async (phoneNumber, name = "", email = "", avatar = "", password = undefined) => {
    const cleanPhone = phoneNumber.trim();
    const userName = name.trim() || `User ${cleanPhone.slice(-4)}`;
    const newUser = {
      name: userName,
      phone: cleanPhone,
      email: email.trim() || "",
      avatar: avatar || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><rect width='128' height='128' rx='64' fill='%231e2438'/><circle cx='64' cy='46' r='22' fill='%2394a3b8'/><path d='M24 114c0-22 18-36 40-36s40 14 40 36' fill='%2394a3b8'/></svg>",
      isProfileComplete: Boolean(name.trim() && email.trim()),
      addresses: []
    };
    if (password === undefined) {
      setUser(newUser);
      localStorage.setItem("sb_user", JSON.stringify(newUser));
      showToast(`Welcome, ${newUser.name}! ✨`);
    }

    try {
      const res = await apiFetch("/auth/customer/login", {
        method: "POST",
        body: JSON.stringify({
          phone: cleanPhone,
          name: name.trim(),
          email: email.trim(),
          ...(password !== undefined ? { password } : {}),
        }),
      });
      if (res && res.user) {
          const syncedUser = {
            ...newUser,
            ...res.user,
            isProfileComplete: Boolean(res.user.name && res.user.email),
            addresses: res.user.addresses?.length
              ? res.user.addresses.map((a) => ({
                ...a,
                title: a.label || a.title || "Home",
                recipientName: a.name || res.user.name,
              }))
              : newUser.addresses,
          };
          setUser(syncedUser);
          localStorage.setItem("sb_user", JSON.stringify(syncedUser));
          if (password !== undefined) {
            showToast(`Welcome, ${syncedUser.name}! ✨`);
          }

          // Restore user's saved cart & wishlist and merge with any guest items
          const uKey = res.user.id || cleanPhone;
          try {
            const savedUserCart = JSON.parse(localStorage.getItem(`sb_user_cart_${uKey}`) || "[]");
            if (Array.isArray(savedUserCart) && savedUserCart.length > 0) {
              setCart((prev) => {
                const merged = [...savedUserCart];
                prev.forEach((item) => {
                  const idx = merged.findIndex(
                    (m) =>
                      String(m?.product?.id) === String(item?.product?.id) &&
                      (m.selectedVariant || "") === (item.selectedVariant || "")
                  );
                  if (idx >= 0) {
                    merged[idx] = { ...merged[idx], quantity: merged[idx].quantity + item.quantity };
                  } else {
                    merged.push(item);
                  }
                });
                return merged;
              });
            }
          } catch { }
          try {
            const savedUserWishlist = JSON.parse(localStorage.getItem(`sb_user_wishlist_${uKey}`) || "[]");
            if (Array.isArray(savedUserWishlist) && savedUserWishlist.length > 0) {
              setWishlist((prev) => Array.from(new Set([...savedUserWishlist, ...prev])));
            }
          } catch { }

          // Fetch customer's live orders and queries from MySQL
          apiFetch(`/orders?customerId=${encodeURIComponent(res.user.id)}&phone=${encodeURIComponent(cleanPhone)}`)
            .then((ordData) => {
              if (Array.isArray(ordData) && ordData.length > 0) {
                setOrders(ordData.map(normalizeApiOrder));
              }
            })
            .catch(() => { });

          apiFetch(`/queries?customerId=${encodeURIComponent(res.user.id)}&phone=${encodeURIComponent(cleanPhone)}`)
            .then((qData) => {
              if (Array.isArray(qData) && qData.length > 0) {
                setQueries(qData.map(normalizeApiQuery));
              }
            })
            .catch(() => { });
      }
      return { ok: true, user: res?.user || newUser };
    } catch (err) {
      return { ok: false, error: err?.message || "Authentication failed" };
    }
  };

  const logout = () => {
    const prevUser = user;
    if (prevUser?.id || prevUser?.email) {
      fetch(`${API_BASE}/analytics/offline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: prevUser.id || "", userEmail: prevUser.email || "" }),
        keepalive: true,
      }).catch(() => {});
    }
    setUser(null);
    setCart([]);
    setWishlist([]);
    setOrders([]);
    setQueries([]);
    localStorage.removeItem("sb_user");
    localStorage.removeItem("sb_cart");
    localStorage.removeItem("sb_wishlist");
    localStorage.removeItem("sb_orders");
    localStorage.removeItem("sb_queries");
    showToast("Logged out successfully");
  };

  // Auto-logout if the logged-in customer is inactivated by admin
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    const checkCustomerStatus = () => {
      apiFetch("/customers")
        .then((list) => {
          if (cancelled || !Array.isArray(list)) return;
          const cust = list.find((c) => c.id === user.id);
          if (!cust) return;
          if (cust.status === "inactive" || cust.status === "archived") {
            setUser(null);
            setCart([]);
            setWishlist([]);
            setOrders([]);
            setQueries([]);
            localStorage.removeItem("sb_user");
            localStorage.removeItem("sb_cart");
            localStorage.removeItem("sb_wishlist");
            localStorage.removeItem("sb_orders");
            localStorage.removeItem("sb_queries");
            showToast("Your account has been deactivated by the administrator. Please contact support.", "error");
          }
        })
        .catch(() => { });
    };
    checkCustomerStatus();
    const interval = setInterval(checkCustomerStatus, 5000);
    window.addEventListener("focus", checkCustomerStatus);
    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("focus", checkCustomerStatus);
    };
  }, [user?.id]);

  const compactCartForStorage = (items) =>
    items.map((item) => {
      const p = item?.product || {};
      const img = typeof p.img === "string" && p.img.length <= 4000 ? p.img : undefined;
      return {
        ...item,
        product: {
          id: p.id,
          name: p.name,
          price: p.price,
          originalPrice: p.originalPrice,
          category: p.category,
          subCategory: p.subCategory,
          ...(p.stock !== undefined ? { stock: p.stock } : {}),
          ...(Array.isArray(p.highlights) ? { highlights: p.highlights } : {}),
          ...(img ? { img } : {}),
        },
      };
    });

  const safeSetStorage = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn(`Storage quota exceeded for "${key}":`, e);
    }
  };

  // Sync to local storage & MySQL guest persistence
  const guestCartSyncTimerRef = useRef(null);
  useEffect(() => {
    const compactCart = compactCartForStorage(cart);
    safeSetStorage("sb_cart", compactCart);
    const uKey = user?.id || user?.phone;
    if (uKey) {
      safeSetStorage(`sb_user_cart_${uKey}`, compactCart);
    } else if (guestHydrated && !user) {
      if (guestCartSyncTimerRef.current) clearTimeout(guestCartSyncTimerRef.current);
      guestCartSyncTimerRef.current = setTimeout(() => {
        apiFetch(`/guest/${encodeURIComponent(guestId)}/cart`, {
          method: "PUT",
          body: JSON.stringify({ items: cart }),
        }).catch(() => { });
      }, 150);
    }
    return () => {
      if (guestCartSyncTimerRef.current) clearTimeout(guestCartSyncTimerRef.current);
    };
  }, [cart, guestHydrated, user, guestId]);

  useEffect(() => {
    safeSetStorage("sb_wishlist", wishlist);
    const uKey = user?.id || user?.phone;
    if (uKey) {
      safeSetStorage(`sb_user_wishlist_${uKey}`, wishlist);
    } else if (guestHydrated && !user) {
      apiFetch(`/guest/${encodeURIComponent(guestId)}/wishlist`, {
        method: "PUT",
        body: JSON.stringify({ productIds: wishlist }),
      }).catch(() => { });
    }
  }, [wishlist, guestHydrated, user, guestId]);

  const compactOrdersForStorage = (orderList) =>
    orderList.map((o) => {
      const stripLargeImg = (it) => ({
        ...it,
        img: typeof it?.img === "string" && it.img.length <= 4000 ? it.img : "",
      });
      return {
        ...o,
        items: Array.isArray(o.items) ? o.items.map(stripLargeImg) : o.items,
        orderItems: Array.isArray(o.orderItems) ? o.orderItems.map(stripLargeImg) : o.orderItems,
        statusHistory: Array.isArray(o.statusHistory)
          ? o.statusHistory.map(({ attachments, ...rest }) => rest)
          : o.statusHistory,
      };
    });

  useEffect(() => {
    safeSetStorage("sb_orders", compactOrdersForStorage(orders));
  }, [orders]);

  useEffect(() => {
    safeSetStorage("sb_queries", queries);
  }, [queries]);

  useEffect(() => {
    if (user) {
      safeSetStorage("sb_user", user);
    } else {
      localStorage.removeItem("sb_user");
    }
  }, [user]);

  const getAvailableStock = (product, selectedVariant = "") => {
    const live = products.find((p) => String(p.id) === String(product?.id)) || product;
    if (!live) return Infinity;
    if (selectedVariant && Array.isArray(live.colorVariants) && live.colorVariants.length > 0) {
      const variantObj = live.colorVariants.find((v) => v.color === selectedVariant);
      if (variantObj && variantObj.stock !== undefined && variantObj.stock !== null && variantObj.stock !== "") {
        return Math.max(0, Number(variantObj.stock) || 0);
      }
    }
    if (live.stock !== undefined && live.stock !== null && live.stock !== "") {
      return Math.max(0, Number(live.stock) || 0);
    }
    return Infinity;
  };

  // Cart operations
  const addToCart = (product, quantity = 1, options = {}) => {
    if (!product || !product.id) return false;
    const liveProduct = products.find((p) => String(p.id) === String(product.id)) || product;
    const defaultVariantObj =
      Array.isArray(liveProduct?.colorVariants) && liveProduct.colorVariants.length > 0
        ? liveProduct.colorVariants.find((v) => v?.stock === undefined || v?.stock === null || v?.stock === "" || Number(v.stock) > 0) || liveProduct.colorVariants[0]
        : null;
    const targetVariant = options.selectedVariant || defaultVariantObj?.color || "";
    const resolvedVariantObj =
      Array.isArray(liveProduct?.colorVariants)
        ? liveProduct.colorVariants.find((v) => v?.color === targetVariant)
        : null;
    const resolvedProduct =
      resolvedVariantObj && Number(resolvedVariantObj.price) > 0
        ? { ...product, price: Number(resolvedVariantObj.price) }
        : product;
    const maxStock = getAvailableStock(product, targetVariant);
    const existingItem = cart.find(
      (item) => item?.product?.id === product.id && (item.selectedVariant || "") === targetVariant
    );
    const currentQty = existingItem ? Number(existingItem.quantity) || 0 : 0;

    if (maxStock <= 0) {
      showToast("Sorry, this item is currently out of stock.", "error");
      return false;
    }
    if (currentQty >= maxStock) {
      showToast(`Only ${maxStock} left in stock — maximum limit reached in your cart.`, "error");
      return false;
    }

    const allowedAddQty = Math.min(quantity, maxStock - currentQty);

    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) =>
          String(item?.product?.id) === String(product.id) &&
          (item.selectedVariant || "") === targetVariant
      );
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex] = {
          ...updated[existingIndex],
          product: resolvedProduct,
          selectedVariant: targetVariant,
          quantity: updated[existingIndex].quantity + allowedAddQty,
        };
        return updated;
      }
      return [...prevCart, { product: resolvedProduct, quantity: allowedAddQty, ...options, selectedVariant: targetVariant }];
    });

    if (allowedAddQty < quantity) {
      showToast(`Only ${maxStock} available in stock. Cart updated to ${maxStock}.`);
    }

    // Track Add to Cart live in Website Tracking (backend ignores if tracking is OFF)
    try {
      const itemLabel = targetVariant
        ? `${resolvedProduct.name} [${targetVariant}] (x${allowedAddQty})`
        : `${resolvedProduct.name} (x${allowedAddQty})`;
      const itemPrice = (Number(resolvedProduct.price) || 0) * allowedAddQty;
      fetch(`${API_BASE}/analytics/event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "cart",
          userId: user?.id || "",
          userName: user?.name || "Guest Visitor",
          userEmail: user?.email || "",
          userPhone: user?.phone || "",
          pagePath: typeof window !== "undefined" ? window.location.pathname : "/",
          orderAmount: itemPrice,
          orderItems: itemLabel,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore tracking errors
    }
    return true;
  };

  const isSameCartItem = (item, productId, selectedVariant) =>
    String(item?.product?.id) === String(productId) &&
    (selectedVariant === undefined || (item.selectedVariant || "") === (selectedVariant || ""));

  const removeFromCart = (productId, selectedVariant) => {
    setCart((prev) => prev.filter((item) => !isSameCartItem(item, productId, selectedVariant)));
    showToast("Item removed from cart");
  };

  const updateQuantity = (productId, delta, selectedVariant) => {
    const targetItem = cart.find((item) => isSameCartItem(item, productId, selectedVariant));
    if (delta > 0 && targetItem) {
      const maxStock = getAvailableStock(targetItem.product, targetItem.selectedVariant || "");
      if (targetItem.quantity + delta > maxStock) {
        showToast(`Only ${maxStock} left in stock.`, "error");
        return;
      }
    }
    setCart((prev) =>
      prev
        .map((item) => {
          if (isSameCartItem(item, productId, selectedVariant)) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  // Wishlist operations
  const toggleWishlist = (productId) => {
    setWishlist((prev) => {
      if (prev.includes(productId)) {
        showToast("Removed from favorites");
        return prev.filter((id) => id !== productId);
      } else {
        showToast("Added to favorites ❤️");
        return [...prev, productId];
      }
    });
  };

  // Cart Financials
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + (Number(item?.product?.price) || 0) * (Number(item?.quantity) || 0),
    0
  );

  const hasFreeDelivery = (item) => {
    const liveProduct = products.find((p) => String(p.id) === String(item?.product?.id));
    const highlights = liveProduct ? liveProduct.highlights : item?.product?.highlights;
    return Array.isArray(highlights) && highlights.includes("Free Delivery");
  };

  const allItemsFreeDelivery = cart.length > 0 && cart.every(hasFreeDelivery);
  let discountAmount = 0;
  let isFreeShipping = allItemsFreeDelivery;

  if (appliedCoupon) {
    if (appliedCoupon.freeShipping) {
      isFreeShipping = true;
    } else if (appliedCoupon.isFixed) {
      discountAmount = appliedCoupon.discount;
    } else {
      discountAmount = Math.round(cartSubtotal * appliedCoupon.discount);
    }
  }

  // Dynamic category-based delivery charges from Admin -> Settings -> Page Settings
  const [categoryDeliveryCharges, setCategoryDeliveryCharges] = useState([]);
  const [defaultDeliveryCharge, setDefaultDeliveryCharge] = useState({ enabled: true, amount: 99 });
  useEffect(() => {
    const loadSettings = () => {
      fetch("http://localhost:5000/api/settings", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((s) => {
          if (s && Array.isArray(s.deliveryCharges)) {
            setCategoryDeliveryCharges(s.deliveryCharges);
          }
          if (s && s.defaultDeliveryCharge) {
            setDefaultDeliveryCharge({
              enabled: s.defaultDeliveryCharge.enabled !== false,
              amount: Math.max(0, Number(s.defaultDeliveryCharge.amount ?? 99) || 0),
            });
          }
        })
        .catch(() => {});
    };
    loadSettings();
    window.addEventListener("focus", loadSettings);
    return () => window.removeEventListener("focus", loadSettings);
  }, []);

  const enabledDeliveryRules = categoryDeliveryCharges.filter(
    (r) => r && r.enabled && (Number(r.percent) > 0 || Number(r.amount) > 0)
  );
  let hasUnmatchedPaidItem = false;
  const categoryChargeTotal = Math.round(
    cart.reduce((sum, item) => {
      if (hasFreeDelivery(item)) return sum;
      const liveProduct = products.find((p) => String(p.id) === String(item?.product?.id));
      const prod = liveProduct || item?.product || {};
      const cat = String(prod.category || "").trim().toLowerCase();
      const catId = String(prod.categoryId || "").trim().toLowerCase();
      const rule = enabledDeliveryRules.find((r) => {
        const rName = String(r.categoryName || "").trim().toLowerCase();
        const rId = String(r.categoryId || "").trim().toLowerCase();
        return (
          (cat && (rName === cat || rId === cat)) ||
          (catId && (rId === catId || rName === catId))
        );
      });
      if (!rule) {
        hasUnmatchedPaidItem = true;
        return sum;
      }
      const qty = Number(item?.quantity) || 1;
      if (rule.chargeType === "amount" && Number(rule.amount) > 0) {
        return sum + Number(rule.amount) * qty;
      }
      const unitPrice = Number(prod.price ?? item?.product?.price) || 0;
      return sum + (unitPrice * qty * Number(rule.percent || 0)) / 100;
    }, 0)
  );

  const defaultFee =
    hasUnmatchedPaidItem && defaultDeliveryCharge.enabled
      ? Number(defaultDeliveryCharge.amount || 0)
      : 0;

  // Dynamic delivery charge: category rules + default fallback for items without a category rule
  const shippingCost =
    isFreeShipping || cartSubtotal === 0 ? 0 : categoryChargeTotal + defaultFee;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shippingCost);

  // Apply Coupon (validates live against backend DB including usage limits)
  const applyCouponCode = async (code) => {
    const cleanCode = code.replace(/\s+/g, "").toUpperCase();
    if (!cleanCode) {
      return { success: false, message: "Please enter a promo code." };
    }
    if (appliedCoupon && appliedCoupon.code.toUpperCase() !== cleanCode) {
      setAppliedCoupon(null);
    }

    let found = null;
    try {
      const res = await apiFetch("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: cleanCode, subtotal: cartSubtotal }),
      });
      if (!res?.valid || !res?.coupon) {
        return { success: false, message: res?.message || "Invalid promo code." };
      }
      found = res.coupon;
    } catch (err) {
      const msg = err?.message || "Unable to validate promo code.";
      // Keep couponsList in sync when backend says limit reached or inactive
      if (/limit reached|currently|invalid|min purchase|not found/i.test(msg)) {
        refreshStoreCatalog();
      }
      return { success: false, message: msg };
    }

    const usageLimit = Number(found.usageLimit ?? found.usage_limit ?? 0);
    const usageCount = Number(found.usageCount ?? found.usage_count ?? 0);
    if (usageLimit > 0 && usageCount >= usageLimit) {
      return { success: false, message: `Coupon ${found.code} usage limit reached.` };
    }
    const minP = found.numericMinPurchase !== undefined ? found.numericMinPurchase : found.minPurchase;
    if (cartSubtotal < minP) {
      return { success: false, message: `Minimum cart value of ${formatINR(minP)} required for ${found.code}` };
    }
    if (found.freeShipping && allItemsFreeDelivery) {
      return {
        success: false,
        message: `Delivery is already free for your cart items, so ${found.code} is not needed.`,
      };
    }
    setAppliedCoupon(found);
    if (found.freeShipping) {
      showToast(`Promo ${found.code} applied! Free delivery unlocked 🚚`);
      return { success: true, message: `Coupon ${found.code} applied! Free delivery unlocked.` };
    }
    showToast(`Promo ${found.code} applied! Saved discount.`);
    return { success: true, message: `Coupon ${found.code} applied successfully!` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast("Coupon removed");
  };

  // Place Order (persists to MySQL bhatias database)
  const placeOrder = async ({ paymentMode, address }) => {
    const orderItemsPayload = cart.map((item) => ({
      id: item.product.id,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      variant: item.selectedVariant || "",
      color: item.selectedVariant || "",
      img: item.product.img || products.find((p) => String(p.id) === String(item.product.id))?.img || "",
    }));

    try {
      const created = await apiFetch("/orders", {
        method: "POST",
        body: JSON.stringify({
          customerId: user?.id || null,
          customerName: user?.name || address?.recipientName || address?.name || "Guest Customer",
          phone: user?.phone || address?.phone || "",
          email: user?.email || "",
          items: orderItemsPayload,
          subtotal: cartSubtotal,
          discount: discountAmount,
          shipping: shippingCost,
          total: cartTotal,
          paymentMode,
          address: {
            ...address,
            name: address?.name || address?.recipientName || user?.name || "Customer",
          },
          couponCode: appliedCoupon?.code || null,
        }),
      });
      const normalized = normalizeApiOrder({
        ...created,
        couponCode: created.couponCode || appliedCoupon?.code || null,
      });
      setOrders((prev) => [normalized, ...prev]);
      clearCart();
      setAppliedCoupon(null);
      return normalized;
    } catch {
      const newOrder = {
        id: `#ORD-${Math.floor(1000 + Math.random() * 9000)}`,
        date: formatDateTimeDDMMYYYY(),
        status: "Order Placed",
        statusStep: 1,
        carrier: "",
        trackingNumber: "",
        estimatedDelivery: "",
        paymentMode,
        items: orderItemsPayload,
        subtotal: cartSubtotal,
        discount: discountAmount,
        shipping: shippingCost,
        couponCode: appliedCoupon?.code || null,
        total: cartTotal,
        shippingAddress: address
      };
      setOrders((prev) => [newOrder, ...prev]);
      clearCart();
      setAppliedCoupon(null);
      return newOrder;
    }
  };

  const cancelOrder = async (orderId) => {
    try {
      const updated = await apiFetch(`/orders/${encodeURIComponent(orderId)}`, {
        method: "PUT",
        body: JSON.stringify({ status: "cancel", shippingMethod: "", trackingNumber: "" }),
      });
      const normalized = normalizeApiOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...normalized } : o)));
    } catch {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: "Cancelled", webStatus: "Cancelled", statusStep: 1, carrier: "", trackingNumber: "" }
            : o
        )
      );
    }
    showToast("Order cancelled successfully");
  };

  const requestOrderAction = async (orderId, actionType, note = "", attachments = []) => {
    const isReplace = actionType === "replace";
    const targetStatus = isReplace ? "replace" : "return requested";
    const fallbackLabel = isReplace ? "Replacement Requested" : "Return Requested";
    const cleanNote = String(note || "").trim();
    const cleanAttachments = Array.isArray(attachments) ? attachments.slice(0, 5) : [];
    const updated = await apiFetch(`/orders/${encodeURIComponent(orderId)}`, {
      method: "PUT",
      body: JSON.stringify({
        status: targetStatus,
        note: cleanNote,
        attachments: cleanAttachments,
        requireAttachments: true,
      }),
    });
    const normalized = normalizeApiOrder(updated);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...normalized } : o)));
    showToast(isReplace ? "Replacement request submitted!" : "Return request submitted!");
  };

  const submitOrderRating = async (orderId, rating, ratingComment = "", attachments = []) => {
    const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const cleanComment = String(ratingComment || "").trim();
    const cleanAttachments = Array.isArray(attachments) ? attachments.slice(0, 5) : [];
    try {
      const updated = await apiFetch(`/orders/${encodeURIComponent(orderId)}`, {
        method: "PUT",
        body: JSON.stringify({
          rating: cleanRating,
          ratingComment: cleanComment,
          ...(cleanAttachments.length > 0 ? { attachments: cleanAttachments } : {}),
        }),
      });
      const normalized = normalizeApiOrder(updated);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...normalized } : o)));
    } catch {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, rating: cleanRating, ratingComment: cleanComment }
            : o
        )
      );
    }
    showToast("Thank you for your rating & review!");
  };

  // Submit Query / Support Issue (persists to MySQL bhatias database)
  const submitQuery = ({ name, email, phone, message }) => {
    const cleanDigits = (phone || "").replace(/\D/g, "");
    const formattedPhone = cleanDigits.length === 10 ? `+91 ${cleanDigits}` : phone || "";
    const finalName = name || (user ? user.name : "Guest User");
    const finalEmail = email || (user ? user.email : "");
    const finalSubject = message.length > 55 ? `${message.slice(0, 52)}...` : message;

    const tempId = `#QRY-${Math.floor(110 + Math.random() * 890)}`;
    const newQuery = {
      id: tempId,
      name: finalName,
      email: finalEmail,
      phone: formattedPhone,
      subject: finalSubject,
      status: "New",
      date: formatDateTimeDDMMYYYY(),
      messages: [{ sender: "user", text: message, time: formatDateTimeDDMMYYYY() }]
    };

    setQueries((prev) => [newQuery, ...prev]);
    showToast("Your message has been sent to our support team!");

    apiFetch("/queries", {
      method: "POST",
      body: JSON.stringify({
        customerId: user?.id || null,
        guestId: user?.id ? null : guestId,
        name: finalName,
        email: finalEmail,
        phone: formattedPhone,
        subject: finalSubject,
        message,
      }),
    })
      .then((created) => {
        if (created && created.id) {
          setQueries((curr) => curr.map((q) => (q.id === tempId ? normalizeApiQuery(created) : q)));
        }
      })
      .catch(() => { });

    return newQuery;
  };

  // Reply to an existing query by the user (persists to MySQL)
  const replyToQuery = (queryId, replyText) => {
    if (!replyText.trim()) return;

    setQueries((current) =>
      current.map((q) => {
        if (q.id === queryId) {
          const updatedMessages = [
            ...q.messages,
            { sender: "user", text: replyText.trim(), time: "Just now" }
          ];
          return {
            ...q,
            status: "In Progress",
            messages: updatedMessages
          };
        }
        return q;
      })
    );

    showToast("Reply sent! Support team notified.");

    apiFetch(`/queries/${encodeURIComponent(queryId)}/reply`, {
      method: "POST",
      body: JSON.stringify({ sender: "user", text: replyText.trim(), status: "in_progress" }),
    }).catch(() => { });
  };

  const updateUserAndSync = (nextUserOrUpdater) => {
    setUser((prev) => {
      const nextUser = typeof nextUserOrUpdater === "function" ? nextUserOrUpdater(prev) : nextUserOrUpdater;
      if (nextUser && nextUser.id) {
        apiFetch(`/auth/customer/${encodeURIComponent(nextUser.id)}`, {
          method: "PUT",
          body: JSON.stringify({
            name: nextUser.name,
            email: nextUser.email,
            phone: nextUser.phone,
            avatar: nextUser.avatar,
            addresses: (nextUser.addresses || []).map((a) => ({
              label: a.title || a.label || "Home",
              name: a.recipientName || a.name || nextUser.name,
              address: a.address,
              city: a.city,
              state: a.state,
              pincode: a.pincode,
              phone: a.phone || nextUser.phone,
              isDefault: Boolean(a.isDefault),
            })),
          }),
        }).catch(() => { });
      }
      return nextUser;
    });
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        productsLoading,
        categories: liveCategories,
        cmsPages,
        cart,
        wishlist,
        user,
        setUser: updateUserAndSync,
        loginWithPhone,
        logout,
        orders,
        refreshOrders,
        queries,
        appliedCoupon,
        couponsList,
        refreshStoreCatalog,
        cartSubtotal,
        discountAmount,
        shippingCost,
        cartTotal,
        toast,
        showToast,
        addToCart,
        getAvailableStock,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        applyCouponCode,
        removeCoupon,
        placeOrder,
        cancelOrder,
        requestOrderAction,
        submitOrderRating,
        submitQuery,
        replyToQuery
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
