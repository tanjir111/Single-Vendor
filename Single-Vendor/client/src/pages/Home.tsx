import { useProducts, useCategories } from "@/hooks/use-products";
import { ProductCard } from "@/components/ProductCard";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Star } from "lucide-react";
import { motion } from "framer-motion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export default function Home() {
  const [category, setCategory] = useState<string>("all");
  const { data: products, isLoading } = useProducts({ 
    sort: "newest",
    categoryId: category === "all" ? undefined : category
  });
  const { data: categories } = useCategories();

  const featuredProducts = products?.slice(0, 4);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[80vh] flex items-center justify-center bg-zinc-950 text-white overflow-hidden">
        {/* Abstract background elements */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-800 to-zinc-950 opacity-50" />
        
        <div className="container relative z-10 px-4 text-center">
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-5xl md:text-7xl lg:text-9xl font-display font-bold tracking-tighter mb-6"
          >
            ELEVATE <br className="hidden md:block" /> YOUR SPACE
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto mb-10"
          >
            Minimalist design for the modern home. Curated collections that define sophisticated living.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
          >
            <Button asChild size="lg" className="rounded-full px-8 h-14 text-base bg-white text-black hover:bg-zinc-200">
              <Link href="/products">Shop Collection</Link>
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-24 bg-secondary/30">
        <div className="container px-4">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-display font-bold mb-2">Featured Products</h2>
              <p className="text-muted-foreground">Curated selection for your modern home.</p>
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-[180px] bg-background">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button asChild variant="ghost" className="text-base group ml-auto">
                <Link href="/products">
                  View All <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-muted mb-4 rounded-sm" />
                  <div className="h-6 w-2/3 bg-muted mb-2 rounded-sm" />
                  <div className="h-4 w-1/3 bg-muted rounded-sm" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {featuredProducts?.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
              {featuredProducts?.length === 0 && (
                <div className="col-span-full text-center py-12">
                  <p className="text-muted-foreground">No products found in this category.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Categories / Values */}
      <section className="py-24 bg-background border-y">
        <div className="container px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
                <Star className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold">Premium Quality</h3>
              <p className="text-muted-foreground text-balance">Crafted from the finest materials to ensure lasting durability and timeless appeal.</p>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
                <div className="h-6 w-6 rounded-full border-2 border-current" />
              </div>
              <h3 className="text-xl font-bold">Minimalist Design</h3>
              <p className="text-muted-foreground text-balance">Clean lines and thoughtful aesthetics that bring calm to your environment.</p>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
                <ArrowRight className="h-6 w-6" />
              </div>
              <h3 className="text-xl font-bold">Fast Shipping</h3>
              <p className="text-muted-foreground text-balance">Global delivery options to bring exceptional design to your doorstep.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter / CTA */}
      <section className="py-32 bg-zinc-950 text-white text-center">
        <div className="container px-4 max-w-2xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-display font-bold mb-6">Join the Community</h2>
          <p className="text-zinc-400 mb-8 text-lg">Subscribe to receive updates on new collections, exclusive offers, and design inspiration.</p>
          <form className="flex gap-2 max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
            <input 
              type="email" 
              placeholder="Enter your email" 
              className="flex-1 bg-zinc-900 border-zinc-800 text-white px-4 py-3 rounded-md focus:outline-none focus:ring-2 focus:ring-white/20"
            />
            <Button type="submit" className="bg-white text-black hover:bg-zinc-200">Subscribe</Button>
          </form>
        </div>
      </section>
    </div>
  );
}
