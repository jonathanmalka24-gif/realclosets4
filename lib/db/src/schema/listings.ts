import { createInsertSchema } from "drizzle-zod";
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const listingStatusEnum = pgEnum("listing_status", [
  "draft",
  "active",
  "flagged",
  "sold",
]);

export const verificationStatusEnum = pgEnum("verification_status", [
  "needs_review",
  "verified",
  "flagged",
]);

export const buyerActivityTypeEnum = pgEnum("buyer_activity_type", [
  "recent_search",
  "purchase",
]);

export const offerStatusEnum = pgEnum("offer_status", [
  "pending",
  "accepted",
  "declined",
  "withdrawn",
]);

export const listingsTable = pgTable("listings", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  brand: text("brand").notNull(),
  size: text("size").notNull(),
  category: text("category").notNull(),
  price: doublePrecision("price").notNull(),
  condition: text("condition").notNull(),
  sellerName: text("seller_name").notNull(),
  whySelling: text("why_selling").notNull(),
  wornCount: text("worn_count").notNull(),
  verificationCode: text("verification_code").notNull(),
  verificationStatus: verificationStatusEnum("verification_status")
    .notNull()
    .default("needs_review"),
  status: listingStatusEnum("status").notNull().default("active"),
  proof: jsonb("proof")
    .$type<{
      frontPhoto: string;
      backPhoto: string;
      tagPhoto: string;
      motionVideo: string;
      codeIncluded: boolean;
    }>()
    .notNull(),
  trustSignals: jsonb("trust_signals").$type<string[]>().notNull(),
  riskFlags: jsonb("risk_flags").$type<string[]>().notNull(),
  boostedUntil: timestamp("boosted_until", { withTimezone: true }),
  discountPercent: integer("discount_percent").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const savedSearchesTable = pgTable("saved_searches", {
  id: uuid("id").primaryKey().defaultRandom(),
  brand: text("brand").notNull(),
  size: text("size").notNull(),
  maxPrice: doublePrecision("max_price"),
  alertsEnabled: boolean("alerts_enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const buyerActivityTable = pgTable("buyer_activity", {
  id: uuid("id").primaryKey().defaultRandom(),
  activityType: buyerActivityTypeEnum("activity_type").notNull(),
  brand: text("brand").notNull(),
  size: text("size"),
  category: text("category"),
  itemTitle: text("item_title"),
  maxPrice: doublePrecision("max_price"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const offersTable = pgTable("offers", {
  id: uuid("id").primaryKey().defaultRandom(),
  listingId: uuid("listing_id")
    .notNull()
    .references(() => listingsTable.id, { onDelete: "cascade" }),
  buyerName: text("buyer_name").notNull(),
  amount: doublePrecision("amount").notNull(),
  message: text("message").notNull().default(""),
  status: offerStatusEnum("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sellerFollowsTable = pgTable("seller_follows", {
  id: uuid("id").primaryKey().defaultRandom(),
  sellerName: text("seller_name").notNull(),
  followerName: text("follower_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sellersTable = pgTable("sellers", {
  name: text("name").primaryKey(),
  verificationCode: text("verification_code").notNull(),
  salesCount: doublePrecision("sales_count").notNull().default(0),
  referralCode: text("referral_code").unique(),
  creditBalance: doublePrecision("credit_balance").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const referralStatusEnum = pgEnum("referral_status", [
  "pending",
  "granted",
  "denied",
]);

export const referralSignupsTable = pgTable("referral_signups", {
  id: uuid("id").primaryKey().defaultRandom(),
  refererName: text("referer_name").notNull(),
  newUserName: text("new_user_name").notNull(),
  code: text("code").notNull(),
  status: referralStatusEnum("status").notNull().default("pending"),
  creditsGranted: doublePrecision("credits_granted").notNull().default(0),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tradeStatusEnum = pgEnum("trade_status", [
  "pending",
  "accepted",
  "declined",
  "cancelled",
  "shipped",
  "completed",
]);

export const tradesTable = pgTable("trades", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromUser: text("from_user").notNull(),
  toUser: text("to_user").notNull(),
  offeredListingId: uuid("offered_listing_id")
    .notNull()
    .references(() => listingsTable.id, { onDelete: "cascade" }),
  requestedListingId: uuid("requested_listing_id")
    .notNull()
    .references(() => listingsTable.id, { onDelete: "cascade" }),
  message: text("message").notNull().default(""),
  shippingPriceFrom: doublePrecision("shipping_price_from").notNull().default(8),
  shippingPriceTo: doublePrecision("shipping_price_to").notNull().default(8),
  status: tradeStatusEnum("status").notNull().default("pending"),
  fromShippingPaidAt: timestamp("from_shipping_paid_at", { withTimezone: true }),
  toShippingPaidAt: timestamp("to_shipping_paid_at", { withTimezone: true }),
  fromShippedAt: timestamp("from_shipped_at", { withTimezone: true }),
  toShippedAt: timestamp("to_shipped_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertListingSchema = createInsertSchema(listingsTable).omit({
  id: true,
  createdAt: true,
});

export const insertSavedSearchSchema = createInsertSchema(savedSearchesTable).omit({
  id: true,
  createdAt: true,
});

export const insertBuyerActivitySchema = createInsertSchema(buyerActivityTable).omit({
  id: true,
  createdAt: true,
});

export const insertOfferSchema = createInsertSchema(offersTable).omit({
  id: true,
  createdAt: true,
});

export const insertSellerFollowSchema = createInsertSchema(sellerFollowsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertListing = z.infer<typeof insertListingSchema>;
export type Listing = typeof listingsTable.$inferSelect;
export type InsertSavedSearch = z.infer<typeof insertSavedSearchSchema>;
export type SavedSearch = typeof savedSearchesTable.$inferSelect;
export type InsertBuyerActivity = z.infer<typeof insertBuyerActivitySchema>;
export type BuyerActivity = typeof buyerActivityTable.$inferSelect;
export type InsertOffer = z.infer<typeof insertOfferSchema>;
export type Offer = typeof offersTable.$inferSelect;
export type InsertSellerFollow = z.infer<typeof insertSellerFollowSchema>;
export type SellerFollow = typeof sellerFollowsTable.$inferSelect;
export type Seller = typeof sellersTable.$inferSelect;
export type Trade = typeof tradesTable.$inferSelect;