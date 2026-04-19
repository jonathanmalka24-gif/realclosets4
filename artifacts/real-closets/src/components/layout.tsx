import React from "react";
import { Link } from "wouter";
import { Search, Heart, User, ShoppingBag } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="font-serif text-2xl font-bold text-primary tracking-tighter">Real Closets</span>
            </Link>
            <nav className="hidden md:flex gap-6">
              <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Women</Link>
              <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Men</Link>
              <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Vintage</Link>
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center relative">
              <Search className="w-4 h-4 absolute left-3 text-muted-foreground" />
              <input 
                type="search" 
                placeholder="Search brands, items, closets..." 
                className="h-10 w-64 rounded-full bg-muted/50 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              />
            </div>
            <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors">
              <Heart className="w-5 h-5 text-foreground" />
            </button>
            <button className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-muted transition-colors">
              <ShoppingBag className="w-5 h-5 text-foreground" />
            </button>
            <button className="w-10 h-10 flex items-center justify-center rounded-full bg-muted/50 border border-border">
              <User className="w-5 h-5 text-foreground" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>

      <footer className="border-t py-12 bg-card mt-auto">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p className="font-serif text-xl font-bold text-foreground mb-4">Real Closets</p>
          <p className="text-sm max-w-md mx-auto">True secondhand clothing from real people. Verified, personal, and authentic.</p>
        </div>
      </footer>
    </div>
  );
}
