import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Listing } from "@workspace/api-client-react";
import { ShieldCheck, Rocket } from "lucide-react";

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const imageUrl = listing.proof?.frontPhoto || `https://api.dicebear.com/7.x/shapes/svg?seed=${listing.id}&backgroundColor=E5E0D8`;
  const isBoosted = Boolean(listing.boostedUntil && new Date(listing.boostedUntil) > new Date());

  return (
    <div className="group flex flex-col">
      <Link href={`/listings/${listing.id}`} className="block">
        <Card className="overflow-hidden border-0 bg-transparent shadow-none">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border/50 bg-muted">
            <img
              src={imageUrl}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {listing.status === "sold" && (
              <Badge className="absolute left-3 top-3 border-0 bg-foreground text-background shadow-sm">SOLD</Badge>
            )}
            {listing.verificationStatus === "verified" && (
              <Badge className="absolute right-3 top-3 gap-1 border-0 bg-background/90 text-foreground shadow-sm">
                <ShieldCheck className="h-3 w-3 text-primary" />
                Verified
              </Badge>
            )}
            {isBoosted && (
              <Badge className="absolute left-3 bottom-3 gap-1 border-0 bg-secondary text-secondary-foreground shadow-sm">
                <Rocket className="h-3 w-3" />
                Boosted
              </Badge>
            )}
          </div>
          <CardContent className="px-0 pt-3">
            <p className="text-sm font-medium text-foreground line-clamp-1">{listing.title}</p>
            <p className="mt-0.5 text-xs uppercase tracking-wider text-muted-foreground line-clamp-1">
              {listing.brand} · Size {listing.size}
            </p>
            <p className="mt-2 font-serif text-base font-semibold text-foreground">${listing.price}</p>
          </CardContent>
        </Card>
      </Link>
      <Link
        href={`/sellers/${encodeURIComponent(listing.sellerName)}`}
        className="mt-2 flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-secondary/30 font-serif text-[11px] font-semibold text-foreground">
          {listing.sellerName.charAt(0)}
        </span>
        <span className="font-medium text-foreground">{listing.sellerName}</span>
        <span>·</span>
        <span className="line-clamp-1">{listing.wornCount}</span>
      </Link>
    </div>
  );
}
