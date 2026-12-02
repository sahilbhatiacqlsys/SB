// src/context/StoreContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import { PRODUCTS as DEFAULT_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES, ACTIVE_COUPONS, INITIAL_USER_ORDERS, INITIAL_USER_QUERIES } from "../data/storeData";
import { apiFetch } from "../api/client";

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

  useEffect(() => {
    apiFetch("/products")
      .then((data) => {
        if (Array.isArray(data)) {
          setProducts(data.filter((p) => p.status === "active"));
        }
      })
      .catch(() => { });

    apiFetch("/coupons")
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setCouponsList(data.filter((c) => c.status === "active"));
        }
      })
      .catch(() => { });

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
        if (u && (u.id || u.phone)) {
          const qParam = `customerId=${encodeURIComponent(u.id || "")}&phone=${encodeURIComponent(u.phone || "")}`;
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
  }, [guestId]);

  // Cart state: empty by default unless user manually adds items
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem("sb_cart");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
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
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { }
    }
    return [];
  });

  // Applied Coupon state
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // User Profile State: null if logged out, or user object
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("sb_user");
    return saved ? JSON.parse(saved) : null;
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

  const showToast = (message, type = "success") => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Login with phone number (syncs with MySQL customers, orders, and queries)
  const loginWithPhone = (phoneNumber, name = "", email = "", avatar = "") => {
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
    setUser(newUser);
    localStorage.setItem("sb_user", JSON.stringify(newUser));
    showToast(`Welcome, ${newUser.name}! ✨`);

    apiFetch("/auth/customer/login", {
      method: "POST",
      body: JSON.stringify({ phone: cleanPhone, name: name.trim(), email: email.trim() }),
    })
      .then((res) => {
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

          // Restore user's saved cart & wishlist and merge with any guest items
          const uKey = res.user.id || cleanPhone;
          try {
            const savedUserCart = JSON.parse(localStorage.getItem(`sb_user_cart_${uKey}`) || "[]");
            if (Array.isArray(savedUserCart) && savedUserCart.length > 0) {
              setCart((prev) => {
                const merged = [...savedUserCart];
                prev.forEach((item) => {
                  const idx = merged.findIndex(
                    (m) => m.id === item.id && m.selectedVariant === item.selectedVariant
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
      })
      .catch(() => { });

    return newUser;
  };

  const logout = () => {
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

  // Sync to local storage & MySQL guest persistence
  useEffect(() => {
    localStorage.setItem("sb_cart", JSON.stringify(cart));
    const uKey = user?.id || user?.phone;
    if (uKey) {
      localStorage.setItem(`sb_user_cart_${uKey}`, JSON.stringify(cart));
    } else if (guestHydrated && !user) {
      apiFetch(`/guest/${encodeURIComponent(guestId)}/cart`, {
        method: "PUT",
        body: JSON.stringify({ items: cart }),
      }).catch(() => { });
    }
  }, [cart, guestHydrated, user, guestId]);

  useEffect(() => {
    localStorage.setItem("sb_wishlist", JSON.stringify(wishlist));
    const uKey = user?.id || user?.phone;
    if (uKey) {
      localStorage.setItem(`sb_user_wishlist_${uKey}`, JSON.stringify(wishlist));
    } else if (guestHydrated && !user) {
      apiFetch(`/guest/${encodeURIComponent(guestId)}/wishlist`, {
        method: "PUT",
        body: JSON.stringify({ productIds: wishlist }),
      }).catch(() => { });
    }
  }, [wishlist, guestHydrated, user, guestId]);

  useEffect(() => {
    localStorage.setItem("sb_orders", JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem("sb_queries", JSON.stringify(queries));
  }, [queries]);

  useEffect(() => {
    if (user) {
      localStorage.setItem("sb_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("sb_user");
    }
  }, [user]);

  // Cart operations
  const addToCart = (product, quantity = 1, options = {}) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [...prevCart, { product, quantity, ...options }];
    });
    showToast(`Added "${product.name}" to your cart! ✨`);
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast("Item removed from cart");
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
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
  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  let discountAmount = 0;
  let isFreeShipping = false;

  if (appliedCoupon) {
    if (appliedCoupon.freeShipping) {
      isFreeShipping = true;
    } else if (appliedCoupon.isFixed) {
      discountAmount = appliedCoupon.discount;
    } else {
      discountAmount = Math.round(cartSubtotal * appliedCoupon.discount);
    }
  }

  // Specific express delivery charge
  const shippingCost = isFreeShipping || cartSubtotal === 0 ? 0 : 99;
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shippingCost);

  // Apply Coupon
  const applyCouponCode = (code) => {
    const found = couponsList.find((c) => c.code.toUpperCase() === code.trim().toUpperCase())
      || ACTIVE_COUPONS.find((c) => c.code.toUpperCase() === code.trim().toUpperCase());
    if (!found) {
      return { success: false, message: "Invalid promo code. Try CYBER25 or FESTIVE15!" };
    }
    const minP = found.numericMinPurchase !== undefined ? found.numericMinPurchase : found.minPurchase;
    if (cartSubtotal < minP) {
      return { success: false, message: `Minimum cart value of ₹${minP} required for ${found.code}` };
    }
    setAppliedCoupon(found);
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
      img: item.product.img,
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
          address,
          couponCode: appliedCoupon?.code || null,
        }),
      });
      const normalized = normalizeApiOrder(created);
      setOrders((prev) => [normalized, ...prev]);
      clearCart();
      setAppliedCoupon(null);
      return normalized;
    } catch {
      const newOrder = {
        id: `#ORD-${Math.floor(1000 + Math.random() * 9000)}`,
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        status: "Confirmed",
        statusStep: 2,
        carrier: "BlueDart Express",
        trackingNumber: `BD${Math.floor(10000000 + Math.random() * 90000000)}IN`,
        estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric"
        }),
        paymentMode,
        items: orderItemsPayload,
        subtotal: cartSubtotal,
        discount: discountAmount,
        shipping: shippingCost,
        total: cartTotal,
        shippingAddress: address
      };
      setOrders((prev) => [newOrder, ...prev]);
      clearCart();
      setAppliedCoupon(null);
      return newOrder;
    }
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
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      messages: [{ sender: "user", text: message, time: "Just now" }]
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
        categories: liveCategories,
        cmsPages,
        cart,
        wishlist,
        user,
        setUser: updateUserAndSync,
        loginWithPhone,
        logout,
        orders,
        queries,
        appliedCoupon,
        cartSubtotal,
        discountAmount,
        shippingCost,
        cartTotal,
        toast,
        showToast,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        applyCouponCode,
        removeCoupon,
        placeOrder,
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
