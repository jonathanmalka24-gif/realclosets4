import { Router, type IRouter } from "express";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import {
  CreateTradeBody,
  ListTradesQueryParams,
  UpdateTradeBody,
  UpdateTradeParams,
} from "@workspace/api-zod";
import {
  db,
  listingsTable,
  tradesTable,
  type Listing,
  type Trade,
} from "@workspace/db";

const router: IRouter = Router();

const SHIPPING_PRICE = 8;

const normalize = (s: string) => s.trim();

const toApiListing = (listing: Listing) => ({
  id: listing.id,
  title: listing.title,
  brand: listing.brand,
  size: listing.size,
  category: listing.category,
  price: listing.price,
  condition: listing.condition,
  sellerName: listing.sellerName,
  whySelling: listing.whySelling,
  wornCount: listing.wornCount,
  verificationCode: listing.verificationCode,
  verificationStatus: listing.verificationStatus,
  status: listing.status,
  proof: listing.proof,
  trustSignals: listing.trustSignals,
  riskFlags: listing.riskFlags,
  boostedUntil: listing.boostedUntil ? listing.boostedUntil.toISOString() : null,
  createdAt: listing.createdAt.toISOString(),
});

const toApiTrade = (trade: Trade, listingMap: Map<string, Listing>) => {
  const offered = listingMap.get(trade.offeredListingId);
  const requested = listingMap.get(trade.requestedListingId);
  return {
    id: trade.id,
    fromUser: trade.fromUser,
    toUser: trade.toUser,
    offeredListingId: trade.offeredListingId,
    requestedListingId: trade.requestedListingId,
    offeredListing: offered ? toApiListing(offered) : undefined,
    requestedListing: requested ? toApiListing(requested) : undefined,
    message: trade.message,
    shippingPriceFrom: trade.shippingPriceFrom,
    shippingPriceTo: trade.shippingPriceTo,
    status: trade.status,
    fromShippingPaid: Boolean(trade.fromShippingPaidAt),
    toShippingPaid: Boolean(trade.toShippingPaidAt),
    fromShipped: Boolean(trade.fromShippedAt),
    toShipped: Boolean(trade.toShippedAt),
    createdAt: trade.createdAt.toISOString(),
  };
};

const fetchTradesWithListings = async (trades: Trade[]) => {
  if (trades.length === 0) return [];
  const listingIds = Array.from(
    new Set(trades.flatMap((t) => [t.offeredListingId, t.requestedListingId])),
  );
  const listings = await db
    .select()
    .from(listingsTable)
    .where(inArray(listingsTable.id, listingIds));
  const listingMap = new Map(listings.map((l) => [l.id, l]));
  return trades.map((t) => toApiTrade(t, listingMap));
};

router.get("/trades", async (req, res, next) => {
  try {
    const { user } = ListTradesQueryParams.parse(req.query);
    const userName = normalize(user);
    if (!userName) {
      res.status(400).json({ message: "user query param is required" });
      return;
    }
    const trades = await db
      .select()
      .from(tradesTable)
      .where(or(eq(tradesTable.fromUser, userName), eq(tradesTable.toUser, userName)))
      .orderBy(desc(tradesTable.createdAt));
    res.json(await fetchTradesWithListings(trades));
  } catch (error) {
    next(error);
  }
});

router.post("/trades", async (req, res, next) => {
  try {
    const body = CreateTradeBody.parse(req.body);
    const fromUser = normalize(body.fromUser);
    if (!fromUser) {
      res.status(400).json({ message: "fromUser is required" });
      return;
    }
    if (body.offeredListingId === body.requestedListingId) {
      res.status(400).json({ message: "Cannot trade a listing for itself" });
      return;
    }
    const [offered, requested] = await Promise.all([
      db.select().from(listingsTable).where(eq(listingsTable.id, body.offeredListingId)).limit(1),
      db.select().from(listingsTable).where(eq(listingsTable.id, body.requestedListingId)).limit(1),
    ]);
    const offeredListing = offered[0];
    const requestedListing = requested[0];
    if (!offeredListing || !requestedListing) {
      res.status(404).json({ message: "Listing not found" });
      return;
    }
    if (normalize(offeredListing.sellerName) !== fromUser) {
      res.status(403).json({ message: "You can only offer your own listings" });
      return;
    }
    if (normalize(requestedListing.sellerName) === fromUser) {
      res.status(400).json({ message: "Cannot trade with yourself" });
      return;
    }
    if (offeredListing.status !== "active" || requestedListing.status !== "active") {
      res.status(400).json({ message: "Both listings must be active" });
      return;
    }
    const existing = await db
      .select()
      .from(tradesTable)
      .where(
        and(
          eq(tradesTable.offeredListingId, body.offeredListingId),
          eq(tradesTable.requestedListingId, body.requestedListingId),
          eq(tradesTable.status, "pending"),
        ),
      )
      .limit(1);
    if (existing.length > 0) {
      res.status(400).json({ message: "A pending trade already exists for these listings" });
      return;
    }
    const [created] = await db
      .insert(tradesTable)
      .values({
        fromUser,
        toUser: normalize(requestedListing.sellerName),
        offeredListingId: body.offeredListingId,
        requestedListingId: body.requestedListingId,
        message: body.message ?? "",
        shippingPriceFrom: SHIPPING_PRICE,
        shippingPriceTo: SHIPPING_PRICE,
      })
      .returning();
    const [apiTrade] = await fetchTradesWithListings([created]);
    res.status(201).json(apiTrade);
  } catch (error) {
    next(error);
  }
});

router.patch("/trades/:id", async (req, res, next) => {
  try {
    const { id } = UpdateTradeParams.parse(req.params);
    const body = UpdateTradeBody.parse(req.body);
    const actor = normalize(body.actorName);
    if (!actor) {
      res.status(400).json({ message: "actorName is required" });
      return;
    }
    const [trade] = await db.select().from(tradesTable).where(eq(tradesTable.id, id));
    if (!trade) {
      res.status(404).json({ message: "Trade not found" });
      return;
    }
    const isFrom = trade.fromUser === actor;
    const isTo = trade.toUser === actor;
    if (!isFrom && !isTo) {
      res.status(403).json({ message: "You are not part of this trade" });
      return;
    }

    let updated: Trade | undefined;

    switch (body.action) {
      case "accept": {
        if (!isTo) {
          res.status(403).json({ message: "Only the receiver can accept" });
          return;
        }
        if (trade.status !== "pending") {
          res.status(400).json({ message: "Trade is not pending" });
          return;
        }
        [updated] = await db
          .update(tradesTable)
          .set({ status: "accepted" })
          .where(eq(tradesTable.id, id))
          .returning();
        break;
      }
      case "decline": {
        if (!isTo) {
          res.status(403).json({ message: "Only the receiver can decline" });
          return;
        }
        if (trade.status !== "pending") {
          res.status(400).json({ message: "Trade is not pending" });
          return;
        }
        [updated] = await db
          .update(tradesTable)
          .set({ status: "declined" })
          .where(eq(tradesTable.id, id))
          .returning();
        break;
      }
      case "cancel": {
        if (!isFrom) {
          res.status(403).json({ message: "Only the sender can cancel" });
          return;
        }
        if (trade.status !== "pending") {
          res.status(400).json({ message: "Only pending trades can be cancelled" });
          return;
        }
        [updated] = await db
          .update(tradesTable)
          .set({ status: "cancelled" })
          .where(eq(tradesTable.id, id))
          .returning();
        break;
      }
      case "pay_shipping": {
        if (trade.status !== "accepted" && trade.status !== "shipped") {
          res.status(400).json({ message: "Trade must be accepted before paying shipping" });
          return;
        }
        const updates: Partial<Trade> = {};
        if (isFrom) {
          if (trade.fromShippingPaidAt) {
            res.status(400).json({ message: "You have already paid shipping" });
            return;
          }
          updates.fromShippingPaidAt = new Date();
        } else {
          if (trade.toShippingPaidAt) {
            res.status(400).json({ message: "You have already paid shipping" });
            return;
          }
          updates.toShippingPaidAt = new Date();
        }
        [updated] = await db
          .update(tradesTable)
          .set(updates)
          .where(eq(tradesTable.id, id))
          .returning();
        break;
      }
      case "mark_shipped": {
        if (trade.status !== "accepted" && trade.status !== "shipped") {
          res.status(400).json({ message: "Trade must be accepted before shipping" });
          return;
        }
        if (isFrom && !trade.fromShippingPaidAt) {
          res.status(400).json({ message: "Pay your shipping first" });
          return;
        }
        if (isTo && !trade.toShippingPaidAt) {
          res.status(400).json({ message: "Pay your shipping first" });
          return;
        }
        if (isFrom && trade.fromShippedAt) {
          res.status(400).json({ message: "You have already marked as shipped" });
          return;
        }
        if (isTo && trade.toShippedAt) {
          res.status(400).json({ message: "You have already marked as shipped" });
          return;
        }
        updated = await db.transaction(async (tx) => {
          const [current] = await tx
            .select()
            .from(tradesTable)
            .where(eq(tradesTable.id, id))
            .for("update");
          if (!current) return undefined;
          if (current.status !== "accepted" && current.status !== "shipped") {
            return current;
          }
          const updates: Partial<Trade> = {};
          if (isFrom) {
            if (current.fromShippedAt) return current;
            updates.fromShippedAt = new Date();
          } else {
            if (current.toShippedAt) return current;
            updates.toShippedAt = new Date();
          }
          const fromShippedAfter = isFrom ? true : Boolean(current.fromShippedAt);
          const toShippedAfter = isTo ? true : Boolean(current.toShippedAt);
          const bothShipped = fromShippedAfter && toShippedAfter;
          updates.status = bothShipped ? "completed" : "shipped";
          const [next] = await tx
            .update(tradesTable)
            .set(updates)
            .where(eq(tradesTable.id, id))
            .returning();
          if (bothShipped && next) {
            await tx
              .update(listingsTable)
              .set({ status: "sold" })
              .where(
                inArray(listingsTable.id, [next.offeredListingId, next.requestedListingId]),
              );
          }
          return next;
        });
        break;
      }
    }

    if (!updated) {
      res.status(500).json({ message: "Trade update failed" });
      return;
    }
    const [apiTrade] = await fetchTradesWithListings([updated]);
    res.json(apiTrade);
  } catch (error) {
    next(error);
  }
});

export default router;
