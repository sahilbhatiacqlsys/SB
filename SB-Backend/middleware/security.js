const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const hpp = require("hpp");
const compression = require("compression");
const cors = require("cors");

const isProd = process.env.NODE_ENV === "production";

// 1. CORS — restrict origins instead of allowing "*"
function createCorsMiddleware() {
  const envOrigins = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const defaultDevOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:4173",
    "http://localhost:4174",
  ];

  const allowedOrigins = envOrigins.length > 0 ? envOrigins : defaultDevOrigins;

  return cors({
    origin(origin, callback) {
      // Allow non-browser requests (curl, server-to-server, health checks)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Blocked by CORS policy"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  });
}

// 2. Security Headers (Helmet)
function createHelmetMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:"],
        connectSrc: ["'self'"],
        ...(isProd ? {} : { upgradeInsecureRequests: null }),
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    hsts: isProd
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    frameguard: { action: "deny" },
    noSniff: true,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  });
}

// 3. Hide server/IP fingerprinting headers + enforce Permissions-Policy
function hideFingerprintHeaders(req, res, next) {
  res.removeHeader("X-Powered-By");
  res.removeHeader("Server");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  );
  next();
}

// 4. SSL / HTTPS Enforcement in production (behind Nginx / Cloudflare)
function enforceHttps(req, res, next) {
  if (!isProd) return next();
  const proto = req.headers["x-forwarded-proto"];
  if (proto && proto !== "https") {
    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  }
  next();
}

// 5. Rate Limiting (Application-level DDoS & Brute-Force Protection)
const globalApiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: Number(process.env.RATE_LIMIT_MAX) || 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests from this IP. Please try again shortly." },
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login or auth attempts. Please wait 15 minutes." },
});

// 6. Lightweight WAF Middleware (blocks common SQLi, XSS, path traversal, prototype pollution)
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const WAF_PATTERNS = [
  /<script\b[^>]*>/i,
  /javascript\s*:/i,
  /\bon(error|load|click|mouseover|focus)\s*=/i,
  /\bunion\s+(all\s+)?select\b/i,
  /('|\b)\s*or\s+['"]?\d+['"]?\s*=\s*['"]?\d+/i,
  /;\s*(drop|truncate|alter)\s+table\b/i,
  /\b(sleep|benchmark)\s*\(\s*\d+/i,
  /\bwaitfor\s+delay\b/i,
  /\.\.[/\\]/,
  /\0/,
];

function containsMaliciousPayload(value, depth = 0) {
  if (depth > 8 || value == null) return null;

  if (typeof value === "string") {
    // Skip huge strings / base64 image data URLs to avoid false positives on uploads
    if (value.length > 10000 || value.startsWith("data:image/")) return null;
    for (const pattern of WAF_PATTERNS) {
      if (pattern.test(value)) return `Blocked suspicious pattern`;
    }
    return null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const hit = containsMaliciousPayload(item, depth + 1);
      if (hit) return hit;
    }
    return null;
  }

  if (typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key)) return `Forbidden key: ${key}`;
      const hit = containsMaliciousPayload(value[key], depth + 1);
      if (hit) return hit;
    }
  }

  return null;
}

function wafMiddleware(req, res, next) {
  try {
    let decodedUrl = req.originalUrl || req.url || "";
    try {
      decodedUrl = decodeURIComponent(decodedUrl);
    } catch {
      return res.status(400).json({ error: "Malformed request URL" });
    }

    const urlHit = containsMaliciousPayload(decodedUrl);
    if (urlHit) {
      return res.status(403).json({ error: "Request blocked by security filter" });
    }

    const queryHit = containsMaliciousPayload(req.query);
    if (queryHit) {
      return res.status(403).json({ error: "Request blocked by security filter" });
    }

    const paramsHit = containsMaliciousPayload(req.params);
    if (paramsHit) {
      return res.status(403).json({ error: "Request blocked by security filter" });
    }

    if (req.body && typeof req.body === "object") {
      const bodyHit = containsMaliciousPayload(req.body);
      if (bodyHit) {
        return res.status(403).json({ error: "Request blocked by security filter" });
      }
    }

    next();
  } catch {
    return res.status(400).json({ error: "Invalid request payload" });
  }
}

// 7. Smart HTTP Caching headers
const PUBLIC_CACHE_PREFIXES = ["/api/products", "/api/categories", "/api/settings"];
const NO_CACHE_PREFIXES = [
  "/api/auth",
  "/api/orders",
  "/api/customers",
  "/api/finances",
  "/api/analytics",
  "/api/queries",
  "/api/coupons",
  "/api/guest",
];

function cacheControlMiddleware(req, res, next) {
  const path = (req.originalUrl || req.path || "").split("?")[0];

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    return next();
  }

  if (NO_CACHE_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    return next();
  }

  if (PUBLIC_CACHE_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    // Revalidate via ETag so Admin deletes/edits reflect immediately on the Website
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    return next();
  }

  next();
}

// 8. Global Error Handler (prevents leaking stack traces or internal details)
function errorHandler(err, req, res, next) {
  if (err && err.message === "Blocked by CORS policy") {
    return res.status(403).json({ error: "CORS policy denied this origin" });
  }
  console.error("[API Error]", err.message);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({
    error: isProd ? "Internal server error" : err.message || "Internal server error",
  });
}

function applySecurity(app) {
  // Hide Express fingerprint & trust first proxy (Cloudflare / Nginx) for accurate IP rate limiting
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(enforceHttps);
  app.use(compression());
  app.use(createHelmetMiddleware());
  app.use(hideFingerprintHeaders);
  app.use(createCorsMiddleware());
  app.use(hpp());
  app.use("/api", globalApiLimiter);
  app.use("/api/auth", authRateLimiter);
  app.use("/api", cacheControlMiddleware);
}

module.exports = {
  applySecurity,
  wafMiddleware,
  errorHandler,
};
