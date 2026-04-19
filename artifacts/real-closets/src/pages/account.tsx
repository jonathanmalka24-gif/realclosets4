import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, User, Star } from "lucide-react";
import { SavedSearches } from "@/components/saved-searches";
import { FollowedSellers } from "@/components/followed-sellers";

export default function Account() {
  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Account</p>
          <h1 className="mt-2 text-3xl font-medium md:text-5xl">Your closet identity</h1>
        </div>

        <Card className="overflow-hidden border-border/70 bg-card">
          <CardContent className="p-6 md:p-8">
            <div className="flex items-start gap-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="h-8 w-8" />
              </div>
              <div className="flex-1 space-y-3">
                <div>
                  <h2 className="text-2xl font-serif font-medium">Maya's Closet</h2>
                  <p className="text-muted-foreground">Casual seller profile preview</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge className="gap-1 rounded-full bg-primary text-primary-foreground">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Trusted seller
                  </Badge>
                  <Badge variant="outline" className="gap-1 rounded-full">
                    <Star className="h-3.5 w-3.5" />
                    83 trust score
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <FollowedSellers />

        <SavedSearches />

        <Button className="w-full rounded-full md:w-auto">Edit account details</Button>
      </div>
    </Layout>
  );
}