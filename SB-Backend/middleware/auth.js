const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set (min 16 chars) in production environment");
  }
  // Safe dev-only fallback generated per process start when .env omits JWT_SECRET
  if (!global.__sbDevJwtSecret) {
    global.__sbDevJwtSecret = require("crypto").randomBytes(32).toString("hex");
    console.warn("[Security Warning] JWT_SECRET not set in .env; using temporary session secret.");
  }
  return global.__sbDevJwtSecret;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function requireAdmin(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const payload = jwt.verify(token, getJwtSecret());
    if (!payload || !payload.id) {
      return res.status(401).json({ error: "Invalid token" });
    }
    req.admin = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired session token" });
  }
}

module.exports = {
  getJwtSecret,
  requireAdmin,
};
