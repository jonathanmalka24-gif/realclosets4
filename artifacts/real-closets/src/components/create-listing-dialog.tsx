import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  useCreateListing,
  useGetSellerVerification,
  getGetSellerVerificationQueryKey,
  getListListingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Camera, Tag, Video, Sparkles, ShieldCheck } from "lucide-react";

const formSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  brand: z.string().min(1, "Brand is required"),
  size: z.string().min(1, "Size is required"),
  category: z.string().min(1, "Category is required"),
  price: z.coerce.number().min(1, "Price must be greater than 0"),
  condition: z.string().min(1, "Condition is required"),
  sellerName: z.string().min(1, "Your name is required"),
  whySelling: z.string().min(8, "Tell us a bit more about why you're selling this"),
  wornCount: z.string().min(1, "Estimate how many times you've worn it"),
  codeIncluded: z.boolean().default(false),
  verificationCode: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const conditions = [
  "New with tags",
  "New without tags",
  "Excellent",
  "Good",
  "Fair - needs love"
];

const categories = [
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Shoes",
  "Accessories",
  "Vintage"
];

const wornCounts = [
  "Never worn",
  "Tried on once",
  "Worn 1-5 times",
  "Worn regularly",
  "A wardrobe staple"
];

export function CreateListingDialog({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createListing = useCreateListing();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      brand: "",
      size: "",
      category: "",
      price: 0,
      condition: "",
      sellerName: "",
      whySelling: "",
      wornCount: "",
      codeIncluded: false,
    },
  });

  const sellerName = form.watch("sellerName").trim();
  const [debouncedName, setDebouncedName] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedName(sellerName), 400);
    return () => clearTimeout(t);
  }, [sellerName]);

  const { data: verification } = useGetSellerVerification(debouncedName, {
    query: {
      enabled: debouncedName.length > 0,
      queryKey: getGetSellerVerificationQueryKey(debouncedName),
    },
  });
  const isVerifiedSeller = Boolean(verification?.isVerifiedSeller);
  const verificationCode = verification?.verificationCode ?? "";
  const salesUntilVerified = verification?.salesUntilVerified ?? 50;
  const salesCount = verification?.salesCount ?? 0;

  useEffect(() => {
    if (isVerifiedSeller && !form.getValues("codeIncluded")) {
      form.setValue("codeIncluded", true, { shouldValidate: false });
    }
  }, [isVerifiedSeller, form]);

  const onSubmit = (data: FormValues) => {
    if (!isVerifiedSeller && !data.codeIncluded) {
      toast({
        title: "Verification required",
        description: "You must include your seller verification code in your photos.",
        variant: "destructive",
      });
      return;
    }

    createListing.mutate({
      data: {
        title: data.title,
        brand: data.brand,
        size: data.size,
        category: data.category,
        price: data.price,
        condition: data.condition,
        sellerName: data.sellerName,
        whySelling: data.whySelling,
        wornCount: data.wornCount,
        proof: {
          frontPhoto: "placeholder-front.jpg", // Mocking file uploads
          backPhoto: "placeholder-back.jpg",
          tagPhoto: "placeholder-tag.jpg",
          motionVideo: "placeholder-video.mp4",
          codeIncluded: data.codeIncluded
        }
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListListingsQueryKey() });
        setOpen(false);
        form.reset();
        toast({
          title: "Listing submitted",
          description: "Your listing is now under review by the community.",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message || "Failed to create listing. Please try again.",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-border/50">
        <DialogHeader>
          <DialogTitle className="text-2xl font-serif">Clean out your closet</DialogTitle>
          <DialogDescription>
            Real Closets requires proof of life. We verify that every item listed is actually in your possession right now.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 py-4">
            
            <div className="bg-muted/30 p-6 rounded-2xl border border-border border-dashed space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/20 flex flex-col items-center justify-center shrink-0 border border-accent/30 text-accent-foreground">
                  {isVerifiedSeller ? <ShieldCheck className="w-5 h-5" /> : <Camera className="w-5 h-5 mb-0.5" />}
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-foreground mb-1">
                    {isVerifiedSeller ? "Trusted Seller" : "Proof of Life"}
                  </h4>
                  {!debouncedName && (
                    <p className="text-sm text-muted-foreground mb-4">
                      Enter your name below to see your personal verification code.
                    </p>
                  )}
                  {debouncedName && isVerifiedSeller && (
                    <p className="text-sm text-muted-foreground mb-4">
                      You&apos;ve completed {salesCount}+ verified sales — your future listings are auto-trusted.
                      No verification code needed in your photos.
                    </p>
                  )}
                  {debouncedName && !isVerifiedSeller && (
                    <>
                      <p className="text-sm text-muted-foreground mb-2">
                        Include a handwritten note with your personal verification code{" "}
                        <span className="font-mono font-bold text-foreground bg-foreground/10 px-2 py-0.5 rounded">{verificationCode}</span>{" "}
                        in your primary photo. The same code is used for all of your listings.
                      </p>
                      <p className="text-xs text-muted-foreground mb-4">
                        {salesUntilVerified} more verified sales until you become a Trusted Seller and no longer need a code.
                      </p>
                    </>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="aspect-square bg-background rounded-xl border border-border/50 flex flex-col items-center justify-center text-muted-foreground hover:bg-muted/50 transition-colors cursor-pointer group">
                      <Camera className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-medium">{isVerifiedSeller ? "Front" : "Front + Code"}</span>
                    </div>
                    <div className="aspect-square bg-background rounded-xl border border-border/50 flex flex-col items-center justify-center text-muted-foreground hover:bg-muted/50 transition-colors cursor-pointer group">
                      <Camera className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-medium">Back</span>
                    </div>
                    <div className="aspect-square bg-background rounded-xl border border-border/50 flex flex-col items-center justify-center text-muted-foreground hover:bg-muted/50 transition-colors cursor-pointer group">
                      <Tag className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-medium">Tags</span>
                    </div>
                    <div className="aspect-square bg-background rounded-xl border border-border/50 flex flex-col items-center justify-center text-muted-foreground hover:bg-muted/50 transition-colors cursor-pointer group">
                      <Video className="w-6 h-6 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-xs font-medium">Motion (Opt)</span>
                    </div>
                  </div>
                </div>
              </div>

              {!isVerifiedSeller && (
                <FormField
                  control={form.control}
                  name="codeIncluded"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-xl bg-background p-4 border border-border/50 shadow-sm">
                      <FormControl>
                        <Checkbox
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          className="mt-0.5"
                        />
                      </FormControl>
                      <div className="space-y-1 leading-none">
                        <FormLabel className="font-medium">I verify that the code is visible</FormLabel>
                        <FormDescription>
                          I have included a handwritten note with the code{" "}
                          {verificationCode || "(enter your name above to reveal)"} in my primary photo.
                        </FormDescription>
                      </div>
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Item Title</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Vintage Levi's 501s from the 90s" {...field} className="bg-background" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="brand"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Levi's" {...field} className="bg-background" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="size"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Size</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. W32 L30 or Medium" {...field} className="bg-background" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price ($)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                        <Input type="number" placeholder="0.00" {...field} className="pl-7 bg-background" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="condition"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Condition</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Select the condition" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {conditions.map((cond) => (
                          <SelectItem key={cond} value={cond}>{cond}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="bg-secondary/5 p-6 rounded-2xl border border-secondary/20 space-y-6">
              <h4 className="font-serif font-medium text-lg flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-secondary" />
                The Story
              </h4>
              <p className="text-sm text-muted-foreground -mt-4">
                Real Closets is about clothes with history. Tell us about this piece.
              </p>

              <FormField
                control={form.control}
                name="sellerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Name</FormLabel>
                    <FormControl>
                      <Input placeholder="What should buyers call you?" {...field} className="bg-background" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="wornCount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How much did you wear it?</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Be honest!" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {wornCounts.map((count) => (
                          <SelectItem key={count} value={count}>{count}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="whySelling"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Why are you selling it?</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="e.g. I loved this jacket but it doesn't fit my style anymore. Hoping it goes to a good home." 
                        className="resize-none h-24 bg-background" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full">
                Cancel
              </Button>
              <Button type="submit" disabled={createListing.isPending} className="rounded-full shadow-sm">
                {createListing.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Submit for Verification
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
