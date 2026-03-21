import jwt from "jsonwebtoken";
import logger from "../utils/logger.js";

const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key-change-in-production";

export const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ error: "Missing or invalid authorization header" });
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: "Token expired" });
    }
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: "Invalid token" });
    }
    logger.error(`Auth middleware error: ${error.message}`);
    res.status(500).json({ error: "Authentication error" });
  }
};

export const adminMiddleware = (req, res, next) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: "Authorization error" });
  }
};

export const providerMiddleware = (req, res, next) => {
  try {
    if (req.user.role !== "provider") {
      return res.status(403).json({ error: "Provider access required" });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: "Authorization error" });
  }
};
