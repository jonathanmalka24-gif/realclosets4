import { useListListings, useGetClosetReport, useListTrustActivity } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { ListingCard } from "@/components/listing-card";
import { CreateListingDialog } from "@/components/create-listing-dialog";
import { TrustOverview } from "@/components/trust-overview";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Sparkles } from "lucide-react";

export default function Home() {
  const { data: listings, isLoading: isLoadingListings } = useListListings();

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
        <div className="max-w-2xl">
          <h1 className="text-4xl md:text-5xl font-serif font-medium mb-4 text-foreground leading-tight">
            Discover real pieces from real people.
          </h1>
          <p className="text-lg text-muted-foreground">
            No dropshippers. No boutique stores. Just authentic secondhand clothing straight from someone else's closet to yours.
          </p>
        </div>
        <CreateListingDialog>
          <Button size="lg" className="rounded-full shadow-sm font-medium">
            <Plus className="w-4 h-4 mr-2" />
            List an Item
          </Button>
        </CreateListingDialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 xl:col-span-9 space-y-8">
          <div className="flex items-center justify-between border-b pb-4">
            <h2 className="text-2xl font-serif font-medium flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-secondary" />
              Fresh from Closets
            </h2>
            <div className="flex gap-2">
              <span className="text-sm font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full cursor-pointer hover:bg-muted/80 transition-colors">All</span>
              <span className="text-sm font-medium text-foreground bg-accent/20 px-3 py-1 rounded-full cursor-pointer border border-accent/30">Verified</span>
            </div>
          </div>

          {isLoadingListings ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="animate-pulse space-y-4">
                  <div className="bg-muted aspect-[3/4] rounded-2xl"></div>
                  <div className="h-4 bg-muted rounded w-2/3"></div>
                  <div className="h-4 bg-muted rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : listings && listings.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map(listing => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-muted/30 rounded-3xl border border-border border-dashed">
              <p className="text-muted-foreground">No listings found yet. Be the first to share!</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 xl:col-span-3">
          <div className="sticky top-24">
            <TrustOverview />
          </div>
        </div>
      </div>
    </Layout>
  );
}
