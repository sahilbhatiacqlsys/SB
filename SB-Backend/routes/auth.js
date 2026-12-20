const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { getTodayFormatted, logActivity } = require("../utils/helpers");
const { getJwtSecret, requireAdmin } = require("../middleware/auth");
const { logAnalyticsEvent } = require("./analytics");

const router = express.Router();

// Admin Login (accepts email or 'admin' username)
router.post("/admin/login", async (req, res) => {
  try {
    const { email, username, password } = req.body;
    const identifier = (email || username || "").trim().toLowerCase();
    if (!identifier || !password) {
      return res.status(400).json({ error: "Email/username and password are required" });
    }

    const [rows] = await pool.query(
      `SELECT * FROM admins WHERE LOWER(email) = ? OR (? = 'admin' AND email = 'admin@admin.com') LIMIT 1`,
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const admin = rows[0];
    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ id: admin.id, email: admin.email, role: admin.role }, getJwtSecret(), { expiresIn: "7d" });
    await logActivity("Admin Login", `Admin (${admin.name})`, admin.email, "Signed in to SB Admin", "auth");

    res.json({
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update Admin Profile / Password (requires valid Admin JWT)
router.put("/admin/profile", requireAdmin, async (req, res) => {
  try {
    const { name, newEmail, avatar, currentPassword, newPassword } = req.body;
    const [rows] = await pool.query(`SELECT * FROM admins WHERE id = ? LIMIT 1`, [req.admin.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Admin not found" });
    const admin = rows[0];

    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ error: "Current password required" });
      const ok = await bcrypt.compare(currentPassword, admin.password_hash);
      if (!ok) return res.status(400).json({ error: "Current password is incorrect" });
      const hash = await bcrypt.hash(newPassword, 10);
      await pool.query(`UPDATE admins SET password_hash = ? WHERE id = ?`, [hash, admin.id]);
      await logActivity("Password Changed", `Admin (${admin.name})`, admin.email, "Updated admin password", "auth");
      return res.json({ success: true, message: "Password updated successfully" });
    }

    await pool.query(
      `UPDATE admins SET name = ?, email = ?, avatar = ? WHERE id = ?`,
      [name || admin.name, newEmail || admin.email, avatar || admin.avatar, admin.id]
    );
    await logActivity("Profile Updated", `Admin (${name || admin.name})`, newEmail || admin.email, "Updated admin profile", "auth");
    res.json({
      success: true,
      admin: { id: admin.id, name: name || admin.name, email: newEmail || admin.email, role: admin.role, avatar: avatar || admin.avatar },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check if a phone number is already registered (for guest Contact Us validation)
router.get("/check-phone", async (req, res) => {
  try {
    const cleanDigits = (req.query.phone || "").replace(/\D/g, "").slice(-10);
    if (cleanDigits.length < 10) {
      return res.json({ registered: false });
    }
    const [rows] = await pool.query(
      `SELECT id, status FROM customers WHERE REPLACE(REPLACE(phone, ' ', ''), '+91', '') LIKE ? LIMIT 1`,
      [`%${cleanDigits}`]
    );
    res.json({ registered: rows.length > 0, status: rows[0]?.status || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Customer Password / Registration Login
router.post("/customer/login", async (req, res) => {
  try {
    const { phone, name, email, password } = req.body;
    const cleanDigits = (phone || "").replace(/\D/g, "").slice(-10);
    if (cleanDigits.length < 10) {
      return res.status(400).json({ error: "Valid 10-digit phone number required" });
    }
    const formattedPhone = `+91 ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`;
    const altPhone = `+91 ${cleanDigits}`;

    const [rows] = await pool.query(
      `SELECT * FROM customers WHERE REPLACE(REPLACE(phone, ' ', ''), '+91', '') LIKE ? LIMIT 1`,
      [`%${cleanDigits}`]
    );

    let customer;
    const isExistingCustomer = rows.length > 0;
    if (isExistingCustomer) {
      customer = rows[0];
      if (customer.status && customer.status !== "active") {
        return res.status(403).json({ error: `Your account is ${customer.status}. Please contact support.` });
      }
      if (password !== undefined) {
        if (!customer.password_hash) {
          return res.status(401).json({ error: "No password set for this account. Please use Forgot Password." });
        }
        const valid = await bcrypt.compare(password, customer.password_hash);
        if (!valid) {
          return res.status(401).json({ error: "Incorrect password. Please try again." });
        }
      }
      if (name || email) {
        await pool.query(
          `UPDATE customers SET name = COALESCE(NULLIF(?, ''), name), email = COALESCE(NULLIF(?, ''), email) WHERE id = ?`,
          [name || "", email || "", customer.id]
        );
        const [refreshed] = await pool.query(`SELECT * FROM customers WHERE id = ?`, [customer.id]);
        customer = refreshed[0];
      }
    } else {
      const custId = `#CUST-${Math.floor(1100 + Math.random() * 8800)}`;
      const { dateLabel } = getTodayFormatted();
      const displayName = (name || "").trim() || `User ${cleanDigits.slice(-4)}`;
      const custEmail = (email || "").trim() || `user.${cleanDigits}@sbstore.in`;
      const passwordHash = password ? await bcrypt.hash(password, 10) : null;
      await pool.query(
        `INSERT INTO customers (id, name, email, phone, city, location, joined_date, orders_count, total_spent, status, password_hash, avatar, notes)
         VALUES (?, ?, ?, ?, '', '', ?, 0, 0, 'active', ?, ?, 'Registered via Website')`,
        [
          custId,
          displayName,
          custEmail,
          formattedPhone || altPhone,
          dateLabel,
          passwordHash,
          "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 128 128'><rect width='128' height='128' rx='64' fill='%231e2438'/><circle cx='64' cy='46' r='22' fill='%2394a3b8'/><path d='M24 114c0-22 18-36 40-36s40 14 40 36' fill='%2394a3b8'/></svg>",
        ]
      );
      const [created] = await pool.query(`SELECT * FROM customers WHERE id = ?`, [custId]);
      customer = created[0];
      await logActivity("New Customer Registered", displayName, custId, `Signed in via OTP (${formattedPhone})`, "customers");
      logAnalyticsEvent({
        eventType: "signup",
        userId: customer.id,
        userName: customer.name,
        userEmail: customer.email,
        userPhone: customer.phone,
        pagePath: "/login",
      }).catch(() => {});
    }

    // Track login event for existing users (isNewSignup already tracked above)
    if (customer && isExistingCustomer) {
      logAnalyticsEvent({
        eventType: "login",
        userId: customer.id,
        userName: customer.name,
        userEmail: customer.email,
        userPhone: customer.phone,
        pagePath: "/login",
      }).catch(() => {});
    }

    const [addresses] = await pool.query(`SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY id ASC`, [customer.id]);

    res.json({
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        avatar: customer.avatar,
        addresses: addresses.map((a) => ({
          id: a.id,
          label: a.label,
          name: a.name,
          address: a.address,
          city: a.city,
          state: a.state,
          pincode: a.pincode,
          phone: a.phone,
          isDefault: Boolean(a.is_default),
        })),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Customer Reset / Change Password (after Forgot Password OTP)
router.post("/customer/reset-password", async (req, res) => {
  try {
    const { phone, newPassword } = req.body;
    const cleanDigits = (phone || "").replace(/\D/g, "").slice(-10);
    if (cleanDigits.length < 10) {
      return res.status(400).json({ error: "Valid 10-digit phone number required" });
    }
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    const [rows] = await pool.query(
      `SELECT id FROM customers WHERE REPLACE(REPLACE(phone, ' ', ''), '+91', '') LIKE ? LIMIT 1`,
      [`%${cleanDigits}`]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Account not found" });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    await pool.query(`UPDATE customers SET password_hash = ? WHERE id = ?`, [hash, rows[0].id]);
    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update customer profile & addresses
router.put("/customer/:id", async (req, res) => {
  try {
    const custId = decodeURIComponent(req.params.id);
    const { name, email, phone, avatar, addresses } = req.body;
    await pool.query(
      `UPDATE customers SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone), avatar = COALESCE(?, avatar) WHERE id = ?`,
      [name, email, phone, avatar || null, custId]
    );

    if (Array.isArray(addresses)) {
      // Deduplicate incoming addresses & guarantee strictly ONE isDefault = true
      const seenAddr = new Set();
      const uniqueAddresses = [];
      for (const a of addresses) {
        const key = [
          String(a.address || "").trim().toLowerCase(),
          String(a.city || "").trim().toLowerCase(),
          String(a.state || "").trim().toLowerCase(),
          String(a.pincode || "").trim(),
        ].join("|");
        if (!key.replace(/\|/g, "") || seenAddr.has(key)) continue;
        seenAddr.add(key);
        uniqueAddresses.push(a);
      }

      let foundDefault = false;
      const normalizedAddresses = uniqueAddresses.map((a) => {
        if (a.isDefault && !foundDefault) {
          foundDefault = true;
          return { ...a, isDefault: true };
        }
        return { ...a, isDefault: false };
      });
      if (!foundDefault && normalizedAddresses.length > 0) {
        normalizedAddresses[0].isDefault = true;
      }

      // Use a MySQL transaction with customer row lock to prevent concurrent duplicate inserts
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.query(`SELECT id FROM customers WHERE id = ? FOR UPDATE`, [custId]);
        await conn.query(`DELETE FROM customer_addresses WHERE customer_id = ?`, [custId]);
        for (const a of normalizedAddresses) {
          await conn.query(
            `INSERT INTO customer_addresses (customer_id, label, name, address, city, state, pincode, phone, is_default)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              custId,
              a.label || "Home",
              a.name || name || "Customer",
              a.address,
              a.city,
              a.state,
              a.pincode,
              a.phone || phone || "",
              a.isDefault ? 1 : 0,
            ]
          );
        }
        await conn.commit();
      } catch (txErr) {
        await conn.rollback();
        throw txErr;
      } finally {
        conn.release();
      }

      const primaryAddr = normalizedAddresses.find((a) => a.isDefault) || normalizedAddresses[0];
      if (primaryAddr && primaryAddr.city) {
        const newCity = primaryAddr.city;
        const newLocation = primaryAddr.state ? `${primaryAddr.city}, ${primaryAddr.state}` : primaryAddr.city;
        await pool.query(`UPDATE customers SET city = ?, location = ? WHERE id = ?`, [newCity, newLocation, custId]);
      }
    }

    const [rows] = await pool.query(`SELECT * FROM customers WHERE id = ?`, [custId]);
    const [addrRows] = await pool.query(`SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY id ASC`, [custId]);
    if (rows.length === 0) return res.status(404).json({ error: "Customer not found" });

    res.json({
      user: {
        id: rows[0].id,
        name: rows[0].name,
        email: rows[0].email,
        phone: rows[0].phone,
        avatar: rows[0].avatar,
        addresses: addrRows.map((a) => ({
          id: a.id,
          label: a.label,
          name: a.name,
          address: a.address,
          city: a.city,
          state: a.state,
          pincode: a.pincode,
          phone: a.phone,
          isDefault: Boolean(a.is_default),
        })),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
