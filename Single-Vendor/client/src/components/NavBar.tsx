import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Menu, User, LogOut } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function NavBar() {
  const { user, logoutMutation } = useAuth();
  const { data: cartItems } = useCart();
  const [location] = useLocation();

  const cartCount = cartItems?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Mobile Menu */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <div className="flex flex-col gap-6 mt-10">
                <Link href="/" className="text-xl font-display font-bold">LUMINA</Link>
                <div className="flex flex-col gap-4">
                  <Link href="/products" className="text-lg font-medium hover:text-muted-foreground transition-colors">Shop</Link>
                  <Link href="/cart" className="text-lg font-medium hover:text-muted-foreground transition-colors">Cart</Link>
                  {user ? (
                    <>
                      <Link href="/profile" className="text-lg font-medium hover:text-muted-foreground transition-colors">Profile</Link>
                      {user.isAdmin && (
                        <Link href="/admin" className="text-lg font-medium hover:text-muted-foreground transition-colors">Admin</Link>
                      )}
                      <button onClick={() => logoutMutation.mutate()} className="text-lg font-medium text-left hover:text-destructive transition-colors">Logout</button>
                    </>
                  ) : (
                    <Link href="/auth" className="text-lg font-medium hover:text-muted-foreground transition-colors">Login</Link>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        {/* Logo */}
        <div className="flex items-center gap-8">
          <Link href="/" className="text-2xl font-display font-bold tracking-tighter">
            LUMINA
          </Link>
          <div className="hidden md:flex gap-6">
            <Link href="/products" className={`text-sm font-medium transition-colors hover:text-primary/80 ${location === '/products' ? 'text-primary' : 'text-muted-foreground'}`}>
              Shop All
            </Link>
            <Link href="/products?sort=newest" className="text-sm font-medium text-muted-foreground hover:text-primary/80 transition-colors">
              New Arrivals
            </Link>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="hidden md:flex">
                  <User className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
                  {user.username}
                </div>
                <DropdownMenuItem asChild>
                  <Link href="/profile">Profile</Link>
                </DropdownMenuItem>
                {user.isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="font-semibold text-primary">Admin Dashboard</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => logoutMutation.mutate()} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" size="sm" className="hidden md:flex">
              <Link href="/auth">Login</Link>
            </Button>
          )}

          <Button asChild variant="ghost" size="icon" className="relative">
            <Link href="/cart">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {cartCount}
                </span>
              )}
            </Link>
          </Button>
        </div>
      </div>
    </nav>
  );
}
