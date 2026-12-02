import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "owner@worksphere.local";
  const passwordHash = await bcrypt.hash("ChangeMe123!", 10);
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name: "Demo Owner", email, passwordHash }
  });
  let org = await prisma.organization.findFirst({ where: { name: "Demo Organization" } });
  if (!org) org = await prisma.organization.create({ data: { name: "Demo Organization" } });
  await prisma.membership.upsert({
    where: { userId_organizationId: { userId: user.id, organizationId: org.id } },
    update: { role: "OWNER" },
    create: { userId: user.id, organizationId: org.id, role: "OWNER" }
  });
  let project = await prisma.project.findFirst({ where: { organizationId: org.id, name: "Website Revamp" } });
  if (!project) {
    project = await prisma.project.create({ data: { organizationId: org.id, name: "Website Revamp", description: "Demo project for WorkSphere." } });
    await prisma.task.create({ data: { projectId: project.id, title: "Create project plan", description: "Break work into milestones and tasks.", assigneeId: user.id } });
  }
  console.log("Seed complete. Demo login:", email, "/ ChangeMe123!");
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
