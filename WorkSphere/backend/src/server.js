import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "./db.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));

const signToken = (user) => jwt.sign(
  { sub: user.id, email: user.email },
  process.env.JWT_SECRET || "local-development-secret-change-before-deploy",
  { expiresIn: "30m" }
);
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get("/health", (_req, res) => res.json({ status: "ok", service: "worksphere-api" }));

app.post("/api/v1/auth/register", wrap(async (req, res) => {
  const input = z.object({ name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(10), organizationName: z.string().min(2).max(100) }).parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) return res.status(409).json({ error: "Email already registered" });
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: { name: input.name, email: input.email.toLowerCase(), passwordHash,
      memberships: { create: { role: "OWNER", organization: { create: { name: input.organizationName } } } } },
    include: { memberships: true }
  });
  res.status(201).json({ accessToken: signToken(user), user: { id: user.id, name: user.name, email: user.email }, organizationId: user.memberships[0].organizationId });
}));

app.post("/api/v1/auth/login", wrap(async (req, res) => {
  const input = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() }, include: { memberships: true } });
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) return res.status(401).json({ error: "Invalid email or password" });
  if (!user.memberships.length) return res.status(403).json({ error: "User has no organization membership" });
  res.json({ accessToken: signToken(user), user: { id: user.id, name: user.name, email: user.email } });
}));

app.get("/api/v1/me", requireAuth, (req, res) => res.json({ user: req.user }));

app.get("/api/v1/projects", requireAuth, wrap(async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { organizationId: req.user.organizationId },
    include: { _count: { select: { tasks: true } } },
    orderBy: { createdAt: "desc" }
  });
  res.json({ data: projects });
}));

app.post("/api/v1/projects", requireAuth, wrap(async (req, res) => {
  const input = z.object({ name: z.string().min(2).max(120), description: z.string().max(1000).optional() }).parse(req.body);
  if (req.user.role === "AUDITOR") return res.status(403).json({ error: "Auditors cannot create projects" });
  const project = await prisma.project.create({ data: { ...input, organizationId: req.user.organizationId } });
  res.status(201).json({ data: project });
}));

app.get("/api/v1/tasks", requireAuth, wrap(async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { project: { organizationId: req.user.organizationId } },
    include: { project: { select: { id: true, name: true } }, assignee: { select: { id: true, name: true } } },
    orderBy: { updatedAt: "desc" }, take: 100
  });
  res.json({ data: tasks });
}));

app.post("/api/v1/tasks", requireAuth, wrap(async (req, res) => {
  const input = z.object({ projectId: z.string(), title: z.string().min(2).max(180), description: z.string().max(2000).optional(), dueDate: z.string().datetime().optional() }).parse(req.body);
  const project = await prisma.project.findFirst({ where: { id: input.projectId, organizationId: req.user.organizationId } });
  if (!project) return res.status(404).json({ error: "Project not found" });
  const task = await prisma.task.create({ data: { projectId: project.id, title: input.title, description: input.description || "", dueDate: input.dueDate ? new Date(input.dueDate) : null } });
  await prisma.activity.create({ data: { taskId: task.id, actorId: req.user.id, action: "TASK_CREATED", details: { title: task.title } } });
  res.status(201).json({ data: task });
}));

app.patch("/api/v1/tasks/:id", requireAuth, wrap(async (req, res) => {
  const input = z.object({
    version: z.number().int().positive(),
    title: z.string().min(2).max(180).optional(),
    description: z.string().max(2000).optional(),
    status: z.enum(["TODO", "IN_PROGRESS", "BLOCKED", "DONE"]).optional()
  }).parse(req.body);
  const current = await prisma.task.findFirst({ where: { id: req.params.id, project: { organizationId: req.user.organizationId } } });
  if (!current) return res.status(404).json({ error: "Task not found" });
  if (current.version !== input.version) return res.status(409).json({ error: "Stale task version. Refresh before saving.", currentVersion: current.version });
  const { version, ...changes } = input;
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.task.updateMany({
      where: { id: current.id, version },
      data: { ...changes, version: { increment: 1 } }
    });
    if (updated.count !== 1) throw Object.assign(new Error("Concurrent update detected"), { status: 409 });
    const task = await tx.task.findUnique({ where: { id: current.id } });
    await tx.activity.create({ data: { taskId: task.id, actorId: req.user.id, action: "TASK_UPDATED", details: changes } });
    return task;
  });
  res.json({ data: result });
}));

app.get("/api/v1/activity", requireAuth, wrap(async (req, res) => {
  const events = await prisma.activity.findMany({
    where: { task: { project: { organizationId: req.user.organizationId } } },
    include: { actor: { select: { name: true } }, task: { select: { title: true } } },
    orderBy: { createdAt: "desc" }, take: 100
  });
  res.json({ data: events });
}));

app.use((err, _req, res, _next) => {
  if (err instanceof z.ZodError) return res.status(400).json({ error: "Validation failed", details: err.issues.map(i => ({ path: i.path.join("."), message: i.message })) });
  console.error(err);
  res.status(err.status || 500).json({ error: err.status === 409 ? err.message : "Internal server error" });
});

const port = Number(process.env.PORT || 4000);
app.listen(port, () => console.log(`WorkSphere API listening on ${port}`));
