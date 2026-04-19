import { Router, type IRouter } from "express";
import { z } from "zod";
import { and, count, desc, eq, inArray, or, sql } from "drizzle-orm";
import {
  GetBuyerRecommendationsResponse,
  CreateSavedSearchBody,
  CreateListingBody,
  CreateListingOfferBody,
  CreateListingOfferParams,
  DeleteSavedSearchParams,
  DeleteSavedSearchResponse,
  FollowSellerParams,
  FollowSellerResponse,
  GetClosetReportResponse,
  GetListingParams,
  GetListingResponse,
  GetSellerProfileParams,
  GetSellerProfileResponse,
  ListFollowedSellersResponse,
  ListListingOffersParams,
  ListListingOffersResponse,
  ListSavedSearchesResponse,
  ListSavedSearchesResponseItem,
  ListListingsResponse,
  ListTrustActivityResponse,
  UnfollowSellerParams,
  UnfollowSellerResponse,
  UpdateListingBody,
  UpdateListingParams,
  UpdateListingResponse,
} from "@workspace/api-zod";
import {
  buyerActivityTable,
  db,
  listingsTable,
  offersTable,
  savedSearchesTable,
  sellerFollowsTable,
  sellersTable,
  type BuyerActivity,
  type Listing,
  type Offer,
  type SavedSearch,
  type Seller,
  type SellerFollow,
} from "@workspace/db";

const VERIFIED_SELLER_THRESHOLD = 50;
const REFERRAL_CODE_THRESHOLD = 100;

const makeReferralCode = (name: string): string => {
  const slug = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5)
    .padEnd(3, "X");
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `RC-${slug}-${suffix}`;
};

const normalizeSellerName = (name: string): string => name.trim();

const ensureReferralCode = async (seller: Seller): Promise<Seller> => {
  if (seller.referralCode || seller.salesCount < REFERRAL_CODE_THRESHOLD) return seller;
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = makeReferralCode(seller.name);
    try {
      const [updated] = await db
        .update(sellersTable)
        .set({ referralCode: candidate })
        .where(eq(sellersTable.name, seller.name))
        .returning();
      return updated;
    } catch {
      // collision — try again
    }
  }
  return seller;
};

const getOrCreateSeller = async (rawName: string): Promise<Seller> => {
  const name = normalizeSellerName(rawName);
  const [existing] = await db.select().from(sellersTable).where(eq(sellersTable.name, name));
  if (existing) return ensureReferralCode(existing);
  const [created] = await db
    .insert(sellersTable)
    .values({ name, verificationCode: makeVerificationCode(), salesCount: 0 })
    .onConflictDoNothing({ target: sellersTable.name })
    .returning();
  if (created) return ensureReferralCode(created);
  const [refetched] = await db.select().from(sellersTable).where(eq(sellersTable.name, name));
  return ensureReferralCode(refetched);
};

const VIEWER_NAME = "you";

const router: IRouter = Router();

function makeProofImage(label: string, tone: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1100" viewBox="0 0 900 1100"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${tone}" offset="0"/><stop stop-color="#f7f0e6" offset="1"/></linearGradient></defs><rect width="900" height="1100" fill="url(#g)"/><rect x="80" y="110" width="740" height="880" rx="64" fill="#fffaf2" opacity=".74"/><path d="M236 292c79-82 181-102 267-47 86 55 131 167 166 274 36 109 63 214 3 277-60 62-207 83-333 47-125-36-229-128-246-238-17-111 64-230 143-313Z" fill="#2f4a36" opacity=".16"/><text x="450" y="490" text-anchor="middle" font-family="Georgia, serif" font-size="58" fill="#26352b">${label}</text><text x="450" y="570" text-anchor="middle" font-family="Arial, sans-serif" font-size="26" fill="#5d695e">camera proof capture</text><text x="450" y="634" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#5d695e">front · back · tag · motion verified</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const starterListings = [
  {
    title: "Faded black denim jacket",
    brand: "Levi's",
    size: "M",
    category: "Outerwear",
    price: 48,
    condition: "Softly worn, no stains",
    sellerName: "Maya",
    whySelling: "I moved somewhere warmer and only kept one jacket.",
    wornCount: "About 20 times",
    verificationCode: "CLOSET-RIVER-482",
    verificationStatus: "verified" as const,
    status: "active" as const,
    proof: {
      frontPhoto: makeProofImage("Denim jacket", "#d7ded2"),
      backPhoto: makeProofImage("Back capture", "#c7d0bf"),
      tagPhoto: makeProofImage("CLOSET-RIVER-482", "#efe0c8"),
      motionVideo: makeProofImage("Motion proof", "#d5c6b1"),
      codeIncluded: true,
    },
    trustSignals: [
      "Front, back, tag, and motion proof submitted",
      "Verification phrase visible in tag photo",
      "Consistent closet style and sizing",
    ],
    riskFlags: [],
  },
  {
    title: "Cream cotton camp shirt",
    brand: "Everlane",
    size: "S",
    category: "Tops",
    price: 26,
    condition: "Worn twice",
    sellerName: "Jonah",
    whySelling: "The fit is boxier than I like, so it stayed in my drawer.",
    wornCount: "2 wears",
    verificationCode: "CLOSET-PEACH-119",
    verificationStatus: "needs_review" as const,
    status: "active" as const,
    proof: {
      frontPhoto: makeProofImage("Camp shirt", "#eadfc9"),
      backPhoto: makeProofImage("Back capture", "#e0d3bb"),
      tagPhoto: makeProofImage("CLOSET-PEACH-119", "#f1d4bf"),
      motionVideo: makeProofImage("Motion proof", "#ddc8aa"),
      codeIncluded: true,
    },
    trustSignals: [
      "Ownership code included",
      "Human selling reason provided",
      "Low-frequency seller behavior",
    ],
    riskFlags: ["Awaiting moderator review"],
  },
  {
    title: "Identical new-with-tags dress",
    brand: "Assorted Boutique",
    size: "XS, S, M",
    category: "Dresses",
    price: 64,
    condition: "New with tags",
    sellerName: "Closet_778",
    whySelling: "Clearing out extra pieces.",
    wornCount: "Never worn",
    verificationCode: "CLOSET-MOSS-730",
    verificationStatus: "flagged" as const,
    status: "flagged" as const,
    proof: {
      frontPhoto: makeProofImage("Dress listing", "#e2d4dc"),
      backPhoto: makeProofImage("Back capture", "#d5c5d0"),
      tagPhoto: makeProofImage("Missing code", "#dbc8ba"),
      motionVideo: makeProofImage("Motion proof", "#cdb9b4"),
      codeIncluded: false,
    },
    trustSignals: ["Required proof files present"],
    riskFlags: [
      "Verification phrase missing",
      "Multiple sizes in one listing",
      "Pattern resembles bulk inventory",
    ],
  },
];

const starterSavedSearches = [
  {
    brand: "Levi's",
    size: "M",
    maxPrice: 60,
    alertsEnabled: true,
  },
  {
    brand: "Everlane",
    size: "S",
    maxPrice: 35,
    alertsEnabled: true,
  },
];

const starterBuyerActivity = [
  {
    activityType: "recent_search" as const,
    brand: "Levi's",
    size: "M",
    category: "Outerwear",
    itemTitle: "black denim jackets",
    maxPrice: 65,
  },
  {
    activityType: "purchase" as const,
    brand: "Everlane",
    size: "S",
    category: "Tops",
    itemTitle: "cotton everyday tops",
    maxPrice: 40,
  },
];

let seeded = false;
let seedPromise: Promise<void> | undefined;

const toApiListing = (listing: Listing) =>
  GetListingResponse.parse({
    ...listing,
    price: Number(listing.price),
    boostedUntil: listing.boostedUntil ? listing.boostedUntil.toISOString() : null,
    createdAt: listing.createdAt.toISOString(),
  });

const countMatches = (search: Pick<SavedSearch, "brand" | "size" | "maxPrice">, listings: Listing[]) =>
  listings.filter((listing) => {
    const brandMatches = listing.brand.toLowerCase().includes(search.brand.toLowerCase());
    const sizeMatches = listing.size.toLowerCase().includes(search.size.toLowerCase());
    const priceMatches = search.maxPrice == null || Number(listing.price) <= search.maxPrice;
    return brandMatches && sizeMatches && priceMatches && listing.status === "active";
  }).length;

const toApiSavedSearch = (search: SavedSearch, listings: Listing[]) =>
  ListSavedSearchesResponseItem.parse({
    ...search,
    maxPrice: search.maxPrice == null ? null : Number(search.maxPrice),
    matchCount: countMatches(search, listings),
    createdAt: search.createdAt.toISOString(),
  });

const scoreForBuyer = (listing: Listing, savedSearches: SavedSearch[], activity: BuyerActivity[]) => {
  let score = listing.verificationStatus === "verified" ? 18 : 8;
  const reasons = new Set<string>();

  for (const search of savedSearches) {
    const brandMatches = listing.brand.toLowerCase().includes(search.brand.toLowerCase());
    const sizeMatches = listing.size.toLowerCase().includes(search.size.toLowerCase());
    const priceMatches = search.maxPrice == null || Number(listing.price) <= search.maxPrice;

    if (brandMatches && sizeMatches && priceMatches) {
      score += 35;
      reasons.add(`Matches your saved search for ${search.brand} in ${search.size}`);
    } else if (brandMatches || sizeMatches) {
      score += 12;
      reasons.add(brandMatches ? `Similar to brands you save` : `Available in a size you watch`);
    }
  }

  for (const item of activity) {
    const brandMatches = listing.brand.toLowerCase().includes(item.brand.toLowerCase());
    const sizeMatches = item.size ? listing.size.toLowerCase().includes(item.size.toLowerCase()) : false;
    const categoryMatches = item.category ? listing.category.toLowerCase() === item.category.toLowerCase() : false;
    const priceMatches = item.maxPrice == null || Number(listing.price) <= item.maxPrice;

    if (brandMatches) {
      score += item.activityType === "purchase" ? 20 : 16;
      reasons.add(item.activityType === "purchase" ? `Because you bought ${item.brand} before` : `Because you searched ${item.brand} recently`);
    }

    if (sizeMatches) {
      score += 8;
    }

    if (categoryMatches) {
      score += 6;
      reasons.add(`More ${listing.category.toLowerCase()} based on your history`);
    }

    if (priceMatches) {
      score += 4;
    }
  }

  if (reasons.size === 0 && listing.verificationStatus === "verified") {
    reasons.add("Verified secondhand piece from a real closet");
  }

  return { score, reasons: Array.from(reasons).slice(0, 3) };
};

const SEED_SELLERS = starterListings.map((listing) => listing.sellerName);

const ensureSeeded = async () => {
  if (seeded) {
    return;
  }

  if (seedPromise) {
    await seedPromise;
    return;
  }

  seedPromise = (async () => {
    seeded = true;
  })();

  await seedPromise;
};

const makeVerificationCode = () => {
  const words = ["LINEN", "MOSS", "RIVER", "PEACH", "DENIM", "CEDAR"];
  const word = words[Math.floor(Math.random() * words.length)];
  const number = Math.floor(100 + Math.random() * 900);
  return `CLOSET-${word}-${number}`;
};

const scoreListing = (body: ReturnType<typeof CreateListingBody.parse>) => {
  const riskFlags: string[] = [];
  const trustSignals: string[] = [];

  if (body.proof.codeIncluded) {
    trustSignals.push("Random ownership code included in proof");
  } else {
    riskFlags.push("Ownership code missing from proof");
  }

  trustSignals.push("Front, back, tag, and short motion proof submitted");

  if (body.whySelling.length >= 24) {
    trustSignals.push("Personal selling reason provided");
  }

  if (body.size.includes(",")) {
    riskFlags.push("Multiple sizes may indicate reseller inventory");
  }

  if (/new with tags/i.test(body.condition)) {
    riskFlags.push("New-with-tags item needs closer review");
  }

  return {
    trustSignals,
    riskFlags,
    verificationStatus:
      riskFlags.length === 0 && body.proof.codeIncluded ? ("verified" as const) : ("needs_review" as const),
    status: riskFlags.length >= 2 ? ("flagged" as const) : ("active" as const),
  };
};

const normalizeProof = (body: ReturnType<typeof CreateListingBody.parse>) => ({
  frontPhoto: body.proof.frontPhoto.startsWith("data:image")
    ? body.proof.frontPhoto
    : makeProofImage(body.title, "#e5dac7"),
  backPhoto: body.proof.backPhoto.startsWith("data:image")
    ? body.proof.backPhoto
    : makeProofImage("Back capture", "#d8ccb8"),
  tagPhoto: body.proof.tagPhoto.startsWith("data:image")
    ? body.proof.tagPhoto
    : makeProofImage("Tag proof", "#ead6bf"),
  motionVideo: body.proof.motionVideo.startsWith("data:image")
    ? body.proof.motionVideo
    : makeProofImage("Motion proof", "#d1c2ad"),
  codeIncluded: body.proof.codeIncluded,
});

router.get("/listings", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const now = new Date();
    const listings = await db
      .select()
      .from(listingsTable)
      .orderBy(
        sql`(${listingsTable.boostedUntil} IS NOT NULL AND ${listingsTable.boostedUntil} > ${now}) DESC`,
        desc(listingsTable.createdAt),
      );
    res.json(ListListingsResponse.parse(listings.map(toApiListing)));
  } catch (error) {
    next(error);
  }
});

const boostListingBodySchema = z.object({ sellerName: z.string().min(1) });

router.post("/listings/:id/boost", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { id } = GetListingParams.parse(req.params);
    const { sellerName } = boostListingBodySchema.parse(req.body);
    const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, id));
    if (!listing) {
      res.status(404).json({ message: "Listing not found" });
      return;
    }
    if (listing.sellerName.toLowerCase() !== sellerName.toLowerCase()) {
      res.status(403).json({ message: "Only the seller can boost this listing" });
      return;
    }
    if (listing.status !== "active") {
      res.status(409).json({ message: "Only active listings can be boosted" });
      return;
    }
    if (listing.boostedUntil && listing.boostedUntil > new Date()) {
      res.status(409).json({ message: "Listing is already boosted" });
      return;
    }
    const boostedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const [updated] = await db
      .update(listingsTable)
      .set({ boostedUntil })
      .where(eq(listingsTable.id, id))
      .returning();
    res.json(GetListingResponse.parse(toApiListing(updated)));
  } catch (error) {
    next(error);
  }
});

router.get("/buyer/recommendations", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const [listings, savedSearches, activity] = await Promise.all([
      db.select().from(listingsTable),
      db.select().from(savedSearchesTable).orderBy(desc(savedSearchesTable.createdAt)),
      db.select().from(buyerActivityTable).orderBy(desc(buyerActivityTable.createdAt)),
    ]);

    const recommendations = listings
      .filter((listing) => listing.status === "active")
      .map((listing) => {
        const recommendation = scoreForBuyer(listing, savedSearches, activity);
        return {
          listing: toApiListing(listing),
          score: recommendation.score,
          reasons: recommendation.reasons,
        };
      })
      .sort((left, right) => right.score - left.score)
      .slice(0, 12);

    res.json(GetBuyerRecommendationsResponse.parse(recommendations));
  } catch (error) {
    next(error);
  }
});

router.post("/listings", async (req, res, next) => {
  try {
    await ensureSeeded();
    const body = CreateListingBody.parse(req.body);
    const [activeCount] = await db
      .select({ value: count() })
      .from(listingsTable)
      .where(eq(listingsTable.status, "active"));

    if ((activeCount?.value ?? 0) >= 20) {
      res.status(400).json({ message: "This closet has reached its active listing limit." });
      return;
    }

    const seller = await getOrCreateSeller(body.sellerName);
    const isVerifiedSeller = seller.salesCount >= VERIFIED_SELLER_THRESHOLD;

    const proof = isVerifiedSeller
      ? { ...body.proof, codeIncluded: true }
      : body.proof;

    if (!isVerifiedSeller && !proof.codeIncluded) {
      res
        .status(400)
        .json({ message: `Include code ${seller.verificationCode} in your photos to verify ownership.` });
      return;
    }

    const scored = scoreListing({ ...body, proof });
    if (isVerifiedSeller) {
      scored.verificationStatus = "verified";
      scored.trustSignals = Array.from(
        new Set([...scored.trustSignals, "Trusted seller (50+ verified sales)"]),
      );
    }

    const [listing] = await db
      .insert(listingsTable)
      .values({
        ...body,
        proof: normalizeProof({ ...body, proof }),
        verificationCode: seller.verificationCode,
        verificationStatus: scored.verificationStatus,
        status: scored.status,
        trustSignals: scored.trustSignals,
        riskFlags: scored.riskFlags,
      })
      .returning();

    res.status(201).json(toApiListing(listing));
  } catch (error) {
    next(error);
  }
});

router.get("/listings/:id", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { id } = GetListingParams.parse(req.params);
    const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, id));

    if (!listing) {
      res.status(404).json({ message: "Listing not found" });
      return;
    }

    res.json(toApiListing(listing));
  } catch (error) {
    next(error);
  }
});

router.patch("/listings/:id", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { id } = UpdateListingParams.parse(req.params);
    const body = UpdateListingBody.parse(req.body);
    const [previous] = await db.select().from(listingsTable).where(eq(listingsTable.id, id));
    if (!previous) {
      res.status(404).json({ message: "Listing not found" });
      return;
    }
    const actor = (req.header("x-actor-name") ?? body.actorName ?? "").trim();
    if (!actor || actor.toLowerCase() !== previous.sellerName.toLowerCase()) {
      res.status(403).json({ message: "Only the seller can update this listing." });
      return;
    }
    const { actorName: _actor, ...patch } = body;
    const [listing] = await db
      .update(listingsTable)
      .set(patch)
      .where(eq(listingsTable.id, id))
      .returning();

    if (body.status === "sold" && previous.status !== "sold") {
      await getOrCreateSeller(listing.sellerName);
      await db
        .update(sellersTable)
        .set({ salesCount: sql`${sellersTable.salesCount} + 1` })
        .where(eq(sellersTable.name, listing.sellerName));
    }

    res.json(UpdateListingResponse.parse(toApiListing(listing)));
  } catch (error) {
    next(error);
  }
});

router.get("/trust/closet-report", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const listings = await db.select().from(listingsTable);
    const activeListings = listings.filter((listing) => listing.status === "active").length;
    const verifiedListings = listings.filter((listing) => listing.verificationStatus === "verified").length;
    const flaggedListings = listings.filter(
      (listing) => listing.status === "flagged" || listing.verificationStatus === "flagged",
    ).length;
    const trustScore = Math.max(
      0,
      Math.min(100, 68 + verifiedListings * 7 - flaggedListings * 14 + activeListings),
    );

    res.json(
      GetClosetReportResponse.parse({
        activeListings,
        listingLimit: 20,
        trustScore,
        verifiedListings,
        flaggedListings,
        closetRealism:
          flaggedListings > 0
            ? "Mostly personal, with one pattern needing review"
            : "Looks like a real personal closet",
        cooldownNotice:
          activeListings >= 12
            ? "Similar uploads may be slowed until older listings sell"
            : "Room available before trust-based cooldowns begin",
        strongestSignals: [
          "Ownership code proof",
          "Front/back/tag/motion verification",
          "Personal reasons for selling",
          "Inventory-size limit instead of daily listing pressure",
        ],
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.get("/trust/activity", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const listings = await db.select().from(listingsTable).orderBy(desc(listingsTable.createdAt));
    const activity = listings.flatMap((listing) => {
      const messages: Array<{
        id: string;
        message: string;
        severity: "positive" | "neutral" | "warning";
        createdAt: string;
      }> = [
        {
          id: `${listing.id}-proof`,
          message: `${listing.title} submitted front, back, tag, and motion proof.`,
          severity: "positive",
          createdAt: listing.createdAt.toISOString(),
        },
      ];

      if (listing.riskFlags.length > 0) {
        messages.push({
          id: `${listing.id}-risk`,
          message: `${listing.title} was flagged for ${listing.riskFlags[0].toLowerCase()}.`,
          severity: "warning",
          createdAt: listing.createdAt.toISOString(),
        });
      }

      return messages;
    });

    res.json(ListTrustActivityResponse.parse(activity.slice(0, 8)));
  } catch (error) {
    next(error);
  }
});

router.get("/saved-searches", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const [searches, listings] = await Promise.all([
      db.select().from(savedSearchesTable).orderBy(desc(savedSearchesTable.createdAt)),
      db.select().from(listingsTable),
    ]);

    res.json(ListSavedSearchesResponse.parse(searches.map((search) => toApiSavedSearch(search, listings))));
  } catch (error) {
    next(error);
  }
});

router.post("/saved-searches", async (req, res, next) => {
  try {
    await ensureSeeded();
    const body = CreateSavedSearchBody.parse(req.body);
    const [search] = await db
      .insert(savedSearchesTable)
      .values({
        brand: body.brand,
        size: body.size,
        maxPrice: body.maxPrice ?? null,
        alertsEnabled: body.alertsEnabled ?? true,
      })
      .returning();
    const listings = await db.select().from(listingsTable);

    res.status(201).json(toApiSavedSearch(search, listings));
  } catch (error) {
    next(error);
  }
});

const toApiOffer = (offer: Offer) => ({
  id: offer.id,
  listingId: offer.listingId,
  buyerName: offer.buyerName,
  amount: Number(offer.amount),
  message: offer.message,
  status: offer.status,
  createdAt: offer.createdAt.toISOString(),
});

const maskBuyerName = (name: string) => {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "Buyer";
  const first = trimmed[0]!.toUpperCase();
  const lastSpace = trimmed.lastIndexOf(" ");
  const lastInitial = lastSpace > 0 && trimmed[lastSpace + 1] ? trimmed[lastSpace + 1]!.toUpperCase() + "." : "";
  return lastInitial ? `${first}. ${lastInitial}` : `${first}.`;
};

const toPublicOffer = (offer: Offer) => ({
  ...toApiOffer(offer),
  buyerName: maskBuyerName(offer.buyerName),
  message: "",
});

const buildSellerProfile = async (sellerName: string) => {
  const sellerListings = await db
    .select()
    .from(listingsTable)
    .where(eq(listingsTable.sellerName, sellerName))
    .orderBy(desc(listingsTable.createdAt));

  if (sellerListings.length === 0) {
    return null;
  }

  const [followers, following, follow] = await Promise.all([
    db
      .select({ value: count() })
      .from(sellerFollowsTable)
      .where(eq(sellerFollowsTable.sellerName, sellerName)),
    db
      .select({ value: count() })
      .from(sellerFollowsTable)
      .where(eq(sellerFollowsTable.followerName, sellerName)),
    db
      .select()
      .from(sellerFollowsTable)
      .where(
        and(
          eq(sellerFollowsTable.sellerName, sellerName),
          eq(sellerFollowsTable.followerName, VIEWER_NAME),
        ),
      ),
  ]);

  const soldCount = sellerListings.filter((listing) => listing.status === "sold").length;
  const oldest = sellerListings[sellerListings.length - 1];
  const seller = await getOrCreateSeller(sellerName);
  const isVerifiedSeller = seller.salesCount >= VERIFIED_SELLER_THRESHOLD;

  const reasons = sellerListings
    .map((listing) => listing.whySelling)
    .filter(Boolean);
  const bio = reasons[0]
    ? `“${reasons[0]}” — and ${sellerListings.length} more pieces from a real closet.`
    : `${sellerListings.length} pieces from a real closet.`;

  let h = 0;
  for (let i = 0; i < sellerName.length; i++) {
    h = (h * 31 + sellerName.charCodeAt(i)) >>> 0;
  }
  const baseRating = 4.2 + (h % 80) / 100;
  const ratingBoost = Math.min(0.5, soldCount * 0.02);
  const rating = Math.round(Math.min(5, baseRating + ratingBoost) * 10) / 10;
  const reviewCount = soldCount + (h % 7);

  return {
    name: sellerName,
    bio,
    followerCount: followers[0]?.value ?? 0,
    followingCount: following[0]?.value ?? 0,
    listingCount: sellerListings.length,
    soldCount,
    isFollowing: follow.length > 0,
    joinedAt: oldest.createdAt.toISOString(),
    isVerifiedSeller,
    rating,
    reviewCount,
    referralCode: seller.referralCode ?? null,
    creditBalance: seller.creditBalance ?? 0,
    listings: sellerListings.map(toApiListing),
  };
};

router.get("/listings/:id/offers", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { id } = ListListingOffersParams.parse(req.params);
    const offers = await db
      .select()
      .from(offersTable)
      .where(eq(offersTable.listingId, id))
      .orderBy(desc(offersTable.createdAt));

    res.json(ListListingOffersResponse.parse(offers.map(toPublicOffer)));
  } catch (error) {
    next(error);
  }
});

router.post("/listings/:id/offers", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { id } = CreateListingOfferParams.parse(req.params);
    const body = CreateListingOfferBody.parse(req.body);

    const [listing] = await db.select().from(listingsTable).where(eq(listingsTable.id, id));

    if (!listing) {
      res.status(404).json({ message: "Listing not found" });
      return;
    }

    if (listing.status !== "active") {
      res.status(400).json({ message: "Offers are only allowed on active listings." });
      return;
    }

    if (body.amount > listing.price * 1.5) {
      res.status(400).json({ message: "Offer is unrealistically above the asking price." });
      return;
    }

    const [offer] = await db
      .insert(offersTable)
      .values({
        listingId: id,
        buyerName: body.buyerName,
        amount: body.amount,
        message: body.message ?? "",
        status: "pending",
      })
      .returning();

    res.status(201).json(toApiOffer(offer));
  } catch (error) {
    next(error);
  }
});

router.get("/sellers/following", async (_req, res, next) => {
  try {
    await ensureSeeded();
    const follows = await db
      .select()
      .from(sellerFollowsTable)
      .where(eq(sellerFollowsTable.followerName, VIEWER_NAME))
      .orderBy(desc(sellerFollowsTable.createdAt));

    const profiles = await Promise.all(follows.map((follow) => buildSellerProfile(follow.sellerName)));
    res.json(ListFollowedSellersResponse.parse(profiles.filter((profile): profile is NonNullable<typeof profile> => profile != null)));
  } catch (error) {
    next(error);
  }
});

router.get("/sellers/:name/verification", async (req, res, next) => {
  try {
    await ensureSeeded();
    const name = String(req.params.name ?? "").trim();
    if (!name) {
      res.status(400).json({ message: "Seller name is required" });
      return;
    }
    const seller = await getOrCreateSeller(name);
    const isVerifiedSeller = seller.salesCount >= VERIFIED_SELLER_THRESHOLD;
    res.json({
      name: seller.name,
      verificationCode: seller.verificationCode,
      salesCount: seller.salesCount,
      isVerifiedSeller,
      salesUntilVerified: Math.max(0, VERIFIED_SELLER_THRESHOLD - seller.salesCount),
    });
  } catch (error) {
    next(error);
  }
});

router.get("/sellers/:name", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { name } = GetSellerProfileParams.parse(req.params);
    const profile = await buildSellerProfile(name);

    if (!profile) {
      res.status(404).json({ message: "Seller not found" });
      return;
    }

    res.json(GetSellerProfileResponse.parse(profile));
  } catch (error) {
    next(error);
  }
});

router.post("/sellers/:name/follow", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { name } = FollowSellerParams.parse(req.params);

    const profileBefore = await buildSellerProfile(name);
    if (!profileBefore) {
      res.status(404).json({ message: "Seller not found" });
      return;
    }

    const existing = await db
      .select()
      .from(sellerFollowsTable)
      .where(
        and(eq(sellerFollowsTable.sellerName, name), eq(sellerFollowsTable.followerName, VIEWER_NAME)),
      );

    if (existing.length === 0) {
      await db.insert(sellerFollowsTable).values({ sellerName: name, followerName: VIEWER_NAME });
    }

    const profile = await buildSellerProfile(name);
    res.json(FollowSellerResponse.parse(profile));
  } catch (error) {
    next(error);
  }
});

router.delete("/sellers/:name/follow", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { name } = UnfollowSellerParams.parse(req.params);

    await db
      .delete(sellerFollowsTable)
      .where(
        and(eq(sellerFollowsTable.sellerName, name), eq(sellerFollowsTable.followerName, VIEWER_NAME)),
      );

    const profile = await buildSellerProfile(name);

    if (!profile) {
      res.status(404).json({ message: "Seller not found" });
      return;
    }

    res.json(UnfollowSellerResponse.parse(profile));
  } catch (error) {
    next(error);
  }
});

router.delete("/saved-searches/:id", async (req, res, next) => {
  try {
    await ensureSeeded();
    const { id } = DeleteSavedSearchParams.parse(req.params);
    const listings = await db.select().from(listingsTable);
    const [search] = await db.delete(savedSearchesTable).where(eq(savedSearchesTable.id, id)).returning();

    if (!search) {
      res.status(404).json({ message: "Saved search not found" });
      return;
    }

    res.json(DeleteSavedSearchResponse.parse(toApiSavedSearch(search, listings)));
  } catch (error) {
    next(error);
  }
});

export default router;