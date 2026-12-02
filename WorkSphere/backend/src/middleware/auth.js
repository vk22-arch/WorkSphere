import jwt from "jsonwebtoken";
import { prisma } from "../db.js";

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Authentication required" });
    const payload = jwt.verify(token, process.env.JWT_SECRET || "local-development-secret-change-before-deploy");
    const membership = await prisma.membership.findFirst({
      where: { userId: payload.sub },
      include: { organization: true }
    });
    if (!membership) return res.status(403).json({ error: "No organization membership" });
    req.user = { id: payload.sub, email: payload.email, organizationId: membership.organizationId, role: membership.role, organizationName: membership.organization.name };
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired access token" });
  }
}
