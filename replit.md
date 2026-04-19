# Workspace

## Overview

pnpm workspace monorepo using TypeScript. The main user-facing app is Real Closets, a marketplace MVP for true secondhand clothing focused on authenticity, proof of ownership, and anti-reseller trust signals.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS (`artifacts/real-closets`)
- **API framework**: Express 5 (`artifacts/api-server`)
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Product Notes

Real Closets positions itself as “real closets, not stores.” The MVP supports:

- Required onboarding wizard at `/welcome` (6 steps: closet name + profile picture, closet bio/description, favorite brands, style vibe, sizes for tops/bottoms/shoes, favorite categories). Display name and a description of at least 10 characters are required to finish — no skip option. Preferences are saved to localStorage under `realclosets-preferences`; profile picture is stored as a data URL (max 1.5 MB). Account page renders the avatar + bio.
- Closet trades feature: bottom nav `Trades` tab + `/trades` page (inbox/outbox). From any listing detail page, users can open a trade dialog and offer one of their own active listings. Lifecycle: pending → accepted → both pay $8 shipping → both mark shipped → completed (both listings auto-marked sold inside a single DB transaction with row lock for concurrency safety). Backend in `artifacts/api-server/src/routes/trades.ts`, schema `tradesTable` in `lib/db/src/schema/listings.ts`, OpenAPI in `lib/api-spec/openapi.yaml`. Identity is currently client-supplied (consistent with all other endpoints in this prototype — no auth layer yet).
- Bottom nav order: For You, List, Trades, My Shop, Account (Shop renamed to "My Shop").
- Buyer-focused For You home feed with recommendations from saved searches, recent searches, and purchase history
- Dedicated bottom navigation tab for listing an item
- Browsing active secondhand listings
- Creating listings with front, back, tag, and short motion proof requirements
- Persistent per-seller verification code (one code per seller, not per listing); after 50 verified sales the seller becomes a Trusted Seller and is auto-verified, bypassing the code requirement on new listings. A green "Verified Seller" badge appears on their profile.
- Saved search alerts for brand, size, and max price
- Trust and closet-realism reporting
- Listing-level verification states: needs review, verified, flagged
- Inventory-size based anti-reseller mechanics through active listing limits
- Humanizing seller context such as why the seller is selling and how often the item was worn
- Seller profiles at `/sellers/:name` with follow/unfollow and a list of followed sellers
- Buyer offers on listings with a recent-offers panel on the listing detail page
- Endless browse home feed (no marketing) with "From their closet to yours" tagline and seller-forward listing cards

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/real-closets run dev` — run Real Closets frontend locally

## Key Files

- `lib/api-spec/openapi.yaml` — API contract for listings, saved searches, buyer recommendations, and trust endpoints
- `lib/db/src/schema/listings.ts` — Drizzle schema for closet listings, saved searches, and buyer activity
- `artifacts/api-server/src/routes/listings.ts` — listing CRUD, seed data, buyer recommendations, saved searches, trust report, and activity endpoints
- `artifacts/real-closets/src/App.tsx` — Real Closets frontend entry and routes
- `artifacts/real-closets/src/pages/home.tsx` — buyer recommendation feed
- `artifacts/real-closets/src/pages/list-item.tsx` — listing entry page
- `artifacts/real-closets/src/pages/seller-profile.tsx` — seller profile page with follow button and listings
- `artifacts/real-closets/src/components/offer-dialog.tsx` — buyer offer entry dialog
- `artifacts/real-closets/src/components/follow-button.tsx` — follow/unfollow toggle for seller profiles
