import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { SavedSearches } from "@/components/saved-searches";
import { FollowedSellers } from "@/components/followed-sellers";

export default function Account() {
  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Account</p>
          <h1 className="mt-2 text-3xl font-medium md:text-5xl">Your closet identity</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your saved searches and the sellers you follow live here. Once you list items, your closet will show up too.
          </p>
        </div>

        <FollowedSellers />

        <SavedSearches />

        <Button className="w-full rounded-full md:w-auto">Edit account details</Button>
      </div>
    </Layout>
  );
}