import { Layout } from "@/components/layout";
import { CreateListingDialog } from "@/components/create-listing-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Store, ShieldCheck } from "lucide-react";

export default function PersonalShop() {
  return (
    <Layout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Personal Shop</p>
          <h1 className="mt-2 text-3xl font-medium md:text-5xl">Manage your real closet</h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Your shop is intentionally small so buyers know they are browsing a person’s closet, not a store.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 p-6">
              <Store className="h-7 w-7 text-primary" />
              <h2 className="text-xl font-serif font-medium">Active listing limit</h2>
              <p className="text-sm text-muted-foreground">Keep up to 20 active items before cooldowns begin.</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-6">
              <ShieldCheck className="h-7 w-7 text-primary" />
              <h2 className="text-xl font-serif font-medium">Proof-first selling</h2>
              <p className="text-sm text-muted-foreground">Every listing needs front, back, tag, motion, and code proof.</p>
            </CardContent>
          </Card>
        </div>

        <CreateListingDialog>
          <Button size="lg" className="w-full rounded-full md:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            List an Item
          </Button>
        </CreateListingDialog>
      </div>
    </Layout>
  );
}