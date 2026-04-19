import { useGetBuyerRecommendations } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { ListingCard } from "@/components/listing-card";
import { TrustOverview } from "@/components/trust-overview";
import { Loader2, Sparkles } from "lucide-react";

export default function Home() {
  const { data: recommendations, isLoading: isLoadingRecommendations } = useGetBuyerRecommendations();

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-5 mb-8 md:mb-12">
        <div className="max-w-2xl">
          <h1 className="text-3xl md:text-5xl font-serif font-medium mb-3 md:mb-4 text-foreground leading-tight">
            Suggested pieces for your real closet.
          </h1>
          <p className="text-base md:text-lg text-muted-foreground">
            Browse verified secondhand items ranked from your recent searches, saved alerts, and purchase history.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <div className="lg:col-span-8 xl:col-span-9 space-y-8">
          <div className="flex items-center justify-between border-b pb-4">
            <h2 className="text-2xl font-serif font-medium flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-secondary" />
              Recommended for You
            </h2>
            <div className="flex gap-2">
              <span className="text-sm font-medium text-foreground bg-accent/20 px-3 py-1 rounded-full border border-accent/30">Buyer picks</span>
              <span className="text-sm font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">Verified only</span>
            </div>
          </div>

          {isLoadingRecommendations ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="animate-pulse space-y-4">
                  <div className="bg-muted aspect-[3/4] rounded-2xl"></div>
                  <div className="h-4 bg-muted rounded w-2/3"></div>
                  <div className="h-4 bg-muted rounded w-1/3"></div>
                </div>
              ))}
            </div>
          ) : recommendations && recommendations.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {recommendations.map(recommendation => (
                <ListingCard
                  key={recommendation.listing.id}
                  listing={recommendation.listing}
                  recommendationReasons={recommendation.reasons}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-muted/30 rounded-3xl border border-border border-dashed">
              <Loader2 className="mx-auto mb-4 h-6 w-6 animate-spin text-muted-foreground" />
              <p className="text-muted-foreground">Building your buyer recommendations...</p>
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
