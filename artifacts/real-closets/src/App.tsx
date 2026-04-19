import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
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
import Welcome from "@/pages/welcome";
import TradesPage from "@/pages/trades";
import FavoritesPage from "@/pages/favorites";
import AdminPage from "@/pages/admin";
import { hasOnboarded } from "@/lib/preferences";

const queryClient = new QueryClient();

function OnboardingGate() {
  const [location, setLocation] = useLocation();
  useEffect(() => {
    if (location !== "/welcome" && location !== "/admin" && !hasOnboarded()) {
      setLocation("/welcome");
    }
  }, [location, setLocation]);
  return null;
}

function Router() {
  return (
    <>
      <OnboardingGate />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/welcome" component={Welcome} />
        <Route path="/listings/:id" component={ListingDetail} />
        <Route path="/list" component={ListItem} />
        <Route path="/sellers/:name" component={SellerProfile} />
        <Route path="/account" component={Account} />
        <Route path="/shop" component={PersonalShop} />
        <Route path="/trades" component={TradesPage} />
        <Route path="/messages" component={Messages} />
        <Route path="/favorites" component={FavoritesPage} />
        <Route path="/admin" component={AdminPage} />
        <Route component={NotFound} />
      </Switch>
    </>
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
