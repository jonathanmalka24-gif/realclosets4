import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import ListingDetail from "@/pages/listing-detail";
import Account from "@/pages/account";
import PersonalShop from "@/pages/personal-shop";
import Messages from "@/pages/messages";
import ListItem from "@/pages/list-item";
import SellerProfile from "@/pages/seller-profile";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/listings/:id" component={ListingDetail} />
      <Route path="/list" component={ListItem} />
      <Route path="/sellers/:name" component={SellerProfile} />
      <Route path="/account" component={Account} />
      <Route path="/shop" component={PersonalShop} />
      <Route path="/messages" component={Messages} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
