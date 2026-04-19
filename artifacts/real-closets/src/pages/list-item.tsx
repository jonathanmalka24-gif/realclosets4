import { Layout } from "@/components/layout";
import { CreateListingDialog } from "@/components/create-listing-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BadgeCheck, Camera, Plus, ShieldCheck } from "lucide-react";

export default function ListItem() {
  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="space-y-3">
          <p className="text-sm font-bold uppercase tracking-[0.32em] text-primary">List an item</p>
          <h1 className="font-serif text-4xl font-medium leading-tight text-foreground md:text-5xl">
            Sell from your closet, not from inventory.
          </h1>
          <p className="text-base text-muted-foreground md:text-lg">
            Every listing asks for ownership proof and a personal selling reason so buyers know it is truly secondhand.
          </p>
        </div>

        <Card className="overflow-hidden rounded-3xl border-border/70 bg-card/80 shadow-sm">
          <CardContent className="space-y-6 p-6 md:p-8">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-muted/60 p-4">
                <Camera className="mb-3 h-6 w-6 text-primary" />
                <h2 className="font-semibold">Photo proof</h2>
                <p className="mt-1 text-sm text-muted-foreground">Front, back, tag, and motion proof are required.</p>
              </div>
              <div className="rounded-2xl bg-muted/60 p-4">
                <BadgeCheck className="mb-3 h-6 w-6 text-primary" />
                <h2 className="font-semibold">Ownership code</h2>
                <p className="mt-1 text-sm text-muted-foreground">Add the generated code to prove the item is in hand.</p>
              </div>
              <div className="rounded-2xl bg-muted/60 p-4">
                <ShieldCheck className="mb-3 h-6 w-6 text-primary" />
                <h2 className="font-semibold">Reseller checks</h2>
                <p className="mt-1 text-sm text-muted-foreground">Bulk patterns and duplicate sizing get flagged.</p>
              </div>
            </div>

            <CreateListingDialog>
              <Button size="lg" className="w-full rounded-full font-semibold shadow-sm md:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Start listing
              </Button>
            </CreateListingDialog>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}