import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import {
  CreateReferralSignupBody,
  AdminDecideReferralSignupBody,
  AdminDecideReferralSignupParams,
  ListSellerReferralsParams,
} from "@workspace/api-zod";
import {
  db,
  referralSignupsTable,
  sellersTable,
} from "@workspace/db";

const router: IRouter = Router();

const requireAdmin = (req: import("express").Request, res: import("express").Response): boolean => {
  const expected = process.env.ADMIN_TOKEN ?? "";
  const provided = String(req.header("x-admin-token") ?? "");
  if (!expected || provided !== expected) {
    res.status(401).json({ message: "Invalid admin token." });
    return false;
  }
  return true;
};

const toApi = (s: typeof referralSignupsTable.$inferSelect) => ({
  id: s.id,
  refererName: s.refererName,
  newUserName: s.newUserName,
  code: s.code,
  status: s.status,
  creditsGranted: s.creditsGranted,
  decidedAt: s.decidedAt ? s.decidedAt.toISOString() : null,
  createdAt: s.createdAt.toISOString(),
});

router.post("/referral-signups", async (req, res, next) => {
  try {
    const body = CreateReferralSignupBody.parse(req.body);
    const code = body.code.trim().toUpperCase();
    const newUserName = body.newUserName.trim();

    const [seller] = await db
      .select()
      .from(sellersTable)
      .where(eq(sellersTable.referralCode, code));

    if (!seller) {
      res.status(400).json({ message: "That referral code isn't valid." });
      return;
    }

    if (seller.name.toLowerCase() === newUserName.toLowerCase()) {
      res.status(400).json({ message: "You can't refer yourself." });
      return;
    }

    const [signup] = await db
      .insert(referralSignupsTable)
      .values({
        refererName: seller.name,
        newUserName,
        code,
        status: "pending",
      })
      .returning();

    res.status(201).json(toApi(signup));
  } catch (error) {
    next(error);
  }
});

router.get("/sellers/:name/referrals", async (req, res, next) => {
  try {
    const { name } = ListSellerReferralsParams.parse(req.params);
    const rows = await db
      .select()
      .from(referralSignupsTable)
      .where(eq(referralSignupsTable.refererName, name.trim()))
      .orderBy(desc(referralSignupsTable.createdAt));
    res.json(rows.map(toApi));
  } catch (error) {
    next(error);
  }
});

router.get("/admin/referral-signups", async (req, res, next) => {
  try {
    if (!requireAdmin(req, res)) return;
    const rows = await db
      .select()
      .from(referralSignupsTable)
      .orderBy(desc(referralSignupsTable.createdAt));
    res.json(rows.map(toApi));
  } catch (error) {
    next(error);
  }
});

router.post("/admin/referral-signups/:id/decide", async (req, res, next) => {
  try {
    if (!requireAdmin(req, res)) return;
    const { id } = AdminDecideReferralSignupParams.parse(req.params);
    const body = AdminDecideReferralSignupBody.parse(req.body);

    const result = await db.transaction(async (tx) => {
      const [signup] = await tx
        .select()
        .from(referralSignupsTable)
        .where(eq(referralSignupsTable.id, id))
        .for("update");

      if (!signup) return { status: 404 as const };
      if (signup.status !== "pending") {
        return { status: 400 as const, message: "Already decided." };
      }

      if (body.action === "deny") {
        const [updated] = await tx
          .update(referralSignupsTable)
          .set({ status: "denied", decidedAt: new Date() })
          .where(eq(referralSignupsTable.id, id))
          .returning();
        return { status: 200 as const, signup: updated };
      }

      const credits = Math.max(0, body.credits ?? 5);
      const [updated] = await tx
        .update(referralSignupsTable)
        .set({
          status: "granted",
          creditsGranted: credits,
          decidedAt: new Date(),
        })
        .where(eq(referralSignupsTable.id, id))
        .returning();
      await tx
        .update(sellersTable)
        .set({ creditBalance: sql`${sellersTable.creditBalance} + ${credits}` })
        .where(eq(sellersTable.name, signup.refererName));
      return { status: 200 as const, signup: updated };
    });

    if (result.status === 404) {
      res.status(404).json({ message: "Signup not found." });
      return;
    }
    if (result.status === 400) {
      res.status(400).json({ message: result.message ?? "Bad request." });
      return;
    }
    res.json(toApi(result.signup));
  } catch (error) {
    next(error);
  }
});

export default router;
