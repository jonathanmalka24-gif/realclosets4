import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Listing } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatDistanceToNow } from "date-fns";
import { ShieldCheck, ShieldAlert, Clock } from "lucide-react";

interface ListingCardProps {
  listing: Listing;
  recommendationReasons?: string[];
}

export function ListingCard({ listing, recommendationReasons = [] }: ListingCardProps) {
  const imageUrl = listing.proof?.frontPhoto || `https://api.dicebear.com/7.x/shapes/svg?seed=${listing.id}&backgroundColor=E5E0D8`;

  return (
    <Link href={`/listings/${listing.id}`} className="group block">
      <Card className="overflow-hidden border-0 shadow-none bg-transparent h-full flex flex-col">
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-muted mb-3 md:mb-4 border border-border/50 group-hover:shadow-md transition-all duration-300">
          <img 
            src={imageUrl} 
            alt={listing.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {listing.verificationStatus === "verified" && (
              <Badge className="bg-primary text-primary-foreground border-0 shadow-sm gap-1 pl-1.5 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified
              </Badge>
            )}
            {listing.verificationStatus === "needs_review" && (
              <Badge variant="secondary" className="bg-accent text-accent-foreground border-0 shadow-sm gap-1 pl-1.5 font-medium">
                <Clock className="w-3.5 h-3.5" />
                Reviewing
              </Badge>
            )}
            {listing.verificationStatus === "flagged" && (
              <Badge variant="destructive" className="shadow-sm gap-1 pl-1.5 font-medium">
                <ShieldAlert className="w-3.5 h-3.5" />
                Flagged
              </Badge>
            )}
            {listing.status === "sold" && (
              <Badge className="bg-foreground text-background border-0 shadow-sm">
                SOLD
              </Badge>
            )}
          </div>

          <div className="absolute bottom-3 left-3 right-3">
            <div className="space-y-2">
              {recommendationReasons[0] && (
                <div className="bg-secondary/95 text-secondary-foreground backdrop-blur-sm px-3 py-1.5 rounded-full border border-border/40 text-[11px] font-semibold line-clamp-1 shadow-sm">
                  {recommendationReasons[0]}
                </div>
              )}
              <div className="bg-background/90 backdrop-blur-sm px-3 py-2 rounded-xl border border-border/50 text-xs text-muted-foreground line-clamp-2">
                <span className="font-medium text-foreground">{listing.sellerName}'s</span> closet • {listing.whySelling.slice(0, 40)}...
              </div>
            </div>
          </div>
        </div>

        <CardContent className="p-0 flex flex-col flex-grow">
          <div className="flex justify-between items-start mb-1 gap-2">
            <h3 className="font-medium text-foreground text-sm md:text-base truncate">{listing.brand}</h3>
            <span className="font-serif font-semibold text-base md:text-lg text-foreground">${listing.price}</span>
          </div>
          <p className="text-xs md:text-sm text-muted-foreground truncate mb-2">{listing.title}</p>
          <div className="mt-auto flex flex-wrap items-center text-[10px] md:text-xs text-muted-foreground font-medium uppercase tracking-wider gap-1.5 md:gap-2">
            <span>{listing.size}</span>
            <span className="w-1 h-1 rounded-full bg-border"></span>
            <span>{listing.condition}</span>
            <span className="w-1 h-1 rounded-full bg-border"></span>
            <span>{formatDistanceToNow(new Date(listing.createdAt))} ago</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
