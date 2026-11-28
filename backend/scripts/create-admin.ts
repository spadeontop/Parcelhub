import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db, pglite } from "../db";
import { admins } from "../db/schema";

async function applyAdminMigration() {
  const migrationPath = path.resolve(
    __dirname,
    "../db/migrations/0006_admin_panel_and_audit_ledger.sql"
  );
  const sqlContent = fs.readFileSync(migrationPath, "utf-8");
  const statements = sqlContent
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    if (pglite) {
      await pglite.exec(stmt);
    } else {
      await db.execute(sql.raw(stmt));
    }
  }
}

async function main() {
  await applyAdminMigration();

  const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const email = (process.env.ADMIN_EMAIL || "admin@parcelhub.ph").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin123!";
  const firstName = process.env.ADMIN_FIRST_NAME || "Hub";
  const lastName = process.env.ADMIN_LAST_NAME || "Admin";

  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await db.query.admins.findFirst({
    where: eq(admins.username, username),
  });

  if (existing) {
    await db
      .update(admins)
      .set({
        email,
        passwordHash,
        firstName,
        lastName,
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(admins.id, existing.id));
    console.log(`Updated existing admin account: ${username} (${email})`);
  } else {
    await db.insert(admins).values({
      username,
      email,
      passwordHash,
      firstName,
      lastName,
      isActive: true,
    });
    console.log(`Created admin account: ${username} (${email})`);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to create admin:", err);
  process.exit(1);
});
