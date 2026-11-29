// src/context/StoreContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import { PRODUCTS as DEFAULT_PRODUCTS, ACTIVE_COUPONS, INITIAL_USER_ORDERS, INITIAL_USER_QUERIES } from "../data/storeData";

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  // Products state (always refresh with latest catalog updates or saved overrides)
  const [products] = useState(() => {
    const saved = localStorage.getItem("sb_products");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length >= DEFAULT_PRODUCTS.length) return parsed;
      } catch (e) {}
    }
    return DEFAULT_PRODUCTS;
  });

  // Cart state: [ { product, quantity, selectedVariant } ] - preloaded with demo items
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem("sb_cart");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) return parsed;
      } catch (e) {}
    }
    // Default demo cart items
    return [
      { product: DEFAULT_PRODUCTS[0], quantity: 1, selectedVariant: "Space Gray" }, // Airpods Pro Max
      { product: DEFAULT_PRODUCTS[1], quantity: 1, selectedVariant: "UK 9" }        // Nike Cyber Carbon Runner
    ];
  });

  // Wishlist state: array of product IDs - preloaded with demo items
  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem("sb_wishlist");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return [1, 2, 3]; // Airpods, Nike Runner, Apple Watch
  });

  // Applied Coupon state
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // User Profile State: null if logged out, or user object
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("sb_user");
    return saved ? JSON.parse(saved) : null;
  });

  // User Orders state
  const [orders, setOrders] = useState(() => {
    const saved = localStorage.getItem("sb_orders");
    return saved ? JSON.parse(saved) : INITIAL_USER_ORDERS;
  });

  // User Queries state - preloaded with realistic support demo tickets with admin replies
  const [queries, setQueries] = useState(() => {
    const saved = localStorage.getItem("sb_queries");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.length > 0) return parsed;
      } catch (e) {}
    }
    return INITIAL_USER_QUERIES;
  });

  // Toast notifications state
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Login with phone number only (creates user or loads existing)
  const loginWithPhone = (phoneNumber, name = "", email = "", avatar = "") => {
    const cleanPhone = phoneNumber.trim();
    const newUser = {
      name: name.trim() || `User ${cleanPhone.slice(-4)}`,
      phone: cleanPhone,
      email: email.trim() || "",
      avatar: avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
      isProfileComplete: Boolean(name.trim() && email.trim()),
      addresses: [
        {
          id: `addr-${Date.now()}`,
          title: "Home",
          isDefault: true,
          address: "House / Flat No, Street Area",
          city: "New Delhi",
          state: "Delhi",
          pincode: "110001",
          phone: cleanPhone
        }
      ]
    };
    setUser(newUser);
    localStorage.setItem("sb_user", JSON.stringify(newUser));
    showToast(`Welcome, ${newUser.name}! ✨`);
    return newUser;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("sb_user");
    showToast("Logged out successfully");
  };

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem("sb_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("sb_wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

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
    const found = ACTIVE_COUPONS.find((c) => c.code.toUpperCase() === code.trim().toUpperCase());
    if (!found) {
      return { success: false, message: "Invalid promo code. Try CYBER25 or FESTIVE15!" };
    }
    if (cartSubtotal < found.minPurchase) {
      return { success: false, message: `Minimum cart value of ₹${found.minPurchase} required for ${found.code}` };
    }
    setAppliedCoupon(found);
    showToast(`Promo ${found.code} applied! Saved discount.`);
    return { success: true, message: `Coupon ${found.code} applied successfully!` };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast("Coupon removed");
  };

  // Place Order
  const placeOrder = ({ paymentMode, address }) => {
    const newOrder = {
      id: `SB-ORD-${Math.floor(1000 + Math.random() * 9000)}`,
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
      items: cart.map((item) => ({
        id: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        img: item.product.img
      })),
      subtotal: cartSubtotal,
      discount: discountAmount,
      shipping: shippingCost,
      total: cartTotal,
      shippingAddress: address
    };

    setOrders([newOrder, ...orders]);
    clearCart();
    setAppliedCoupon(null);
    return newOrder;
  };

  // Submit Query / Support Issue
  const submitQuery = ({ name, email, phone, message }) => {
    const newQueryId = `QRY-${Math.floor(110 + Math.random() * 890)}`;
    const cleanDigits = (phone || "").replace(/\D/g, "");
    const formattedPhone = cleanDigits.length === 10 ? `+91 ${cleanDigits}` : phone || "";

    const newQuery = {
      id: newQueryId,
      name: name || (user ? user.name : "Guest User"),
      email: email || (user ? user.email : ""),
      phone: formattedPhone,
      subject: message.length > 55 ? `${message.slice(0, 52)}...` : message,
      status: "In Progress",
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      messages: [{ sender: "user", text: message, time: "Just now" }]
    };

    // Auto simulated Admin response after 4 seconds to show realistic conversation & status update
    setTimeout(() => {
      setQueries((current) =>
        current.map((q) => {
          if (q.id === newQueryId) {
            return {
              ...q,
              status: "Replied by Admin",
              messages: [
                ...q.messages,
                {
                  sender: "admin",
                  text: `Hello ${q.name || "Customer"}, our support team has received your inquiry: "${q.subject}". An executive has been assigned and is looking into this.`,
                  time: "Just now"
                }
              ]
            };
          }
          return q;
        })
      );
      showToast("SB Support Team replied to your ticket! 💬");
    }, 4000);

    setQueries([newQuery, ...queries]);
    showToast("Your message has been sent to our support team!");
    return newQuery;
  };

  // Reply to an existing query by the user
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
            status: "In Progress", // Switches back to In Progress until admin replies again
            messages: updatedMessages
          };
        }
        return q;
      })
    );

    showToast("Reply sent! Support team notified.");

    // Simulate follow-up Admin response after 4.5 seconds
    setTimeout(() => {
      setQueries((current) =>
        current.map((q) => {
          if (q.id === queryId) {
            return {
              ...q,
              status: "Replied by Admin",
              messages: [
                ...q.messages,
                {
                  sender: "admin",
                  text: `Thank you for the update. Our support executive has noted this and is expediting resolution.`,
                  time: "Just now"
                }
              ]
            };
          }
          return q;
        })
      );
      showToast("SB Support Team replied to your update! 💬");
    }, 4500);
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        cart,
        wishlist,
        user,
        setUser,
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
