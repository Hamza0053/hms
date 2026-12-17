const crypto = require("crypto");

function ensureCsrfToken(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  return req.session.csrfToken;
}

function csrfProtection(req, res, next) {
  const safeMethods = ["GET", "HEAD", "OPTIONS"];
  if (safeMethods.includes(req.method)) {
    return next();
  }

  if (!req.path.startsWith("/api/")) {
    return next();
  }

  const sessionToken = req.session?.csrfToken;
  const headerToken = req.get("x-csrf-token");

  if (!sessionToken || !headerToken) {
    return res.status(403).json({ error: "Invalid or missing CSRF token." });
  }

  const a = Buffer.from(String(sessionToken));
  const b = Buffer.from(String(headerToken));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(403).json({ error: "Invalid CSRF token." });
  }

  return next();
}

module.exports = { ensureCsrfToken, csrfProtection };
