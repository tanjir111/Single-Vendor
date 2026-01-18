import { useCart, useUpdateCartItem, useRemoveCartItem } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { Loader2, Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Cart() {
  const { data: cartItems, isLoading } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const subtotal = cartItems?.reduce((sum, item) => {
    const price = item.product.discountPrice ? Number(item.product.discountPrice) : Number(item.product.price);
    return sum + (price * item.quantity);
  }, 0) || 0;

  const shipping = subtotal > 150 ? 0 : 15;
  const total = subtotal + shipping;

  if (!cartItems || cartItems.length === 0) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center container px-4">
        <h1 className="text-3xl font-display font-bold mb-4">Your bag is empty</h1>
        <p className="text-muted-foreground mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Button asChild size="lg">
          <Link href="/products">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container px-4 py-12">
        <h1 className="text-4xl font-display font-bold mb-10">Shopping Bag</h1>
        
        <div className="grid lg:grid-cols-3 gap-12">
          {/* Cart Items List */}
          <div className="lg:col-span-2 space-y-8">
            {cartItems.map((item) => (
              <div key={item.id} className="flex gap-6 py-6 border-b last:border-0">
                <div className="h-32 w-24 bg-secondary/30 rounded-md overflow-hidden flex-shrink-0">
                  <img 
                    src={item.product.images[0] || "https://placehold.co/200x300?text=Product"} 
                    alt={item.product.name}
                    className="h-full w-full object-cover" 
                  />
                </div>
                
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-1">
                      <Link href={`/products/${item.product.id}`} className="font-semibold text-lg hover:underline">
                        {item.product.name}
                      </Link>
                      <span className="font-bold">
                        ${(item.product.discountPrice ? Number(item.product.discountPrice) : Number(item.product.price)) * item.quantity}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground capitalize">{item.product.category?.name || 'Item'}</p>
                  </div>

                  <div className="flex justify-between items-end">
                    <div className="flex items-center border rounded-md h-9">
                      <button 
                        onClick={() => updateItem.mutate({ id: item.id, quantity: Math.max(1, item.quantity - 1) })}
                        disabled={item.quantity <= 1 || updateItem.isPending}
                        className="px-3 h-full hover:bg-secondary transition-colors disabled:opacity-50"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button 
                        onClick={() => updateItem.mutate({ id: item.id, quantity: item.quantity + 1 })}
                        disabled={updateItem.isPending}
                        className="px-3 h-full hover:bg-secondary transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <button 
                      onClick={() => removeItem.mutate(item.id)}
                      disabled={removeItem.isPending}
                      className="text-sm text-muted-foreground hover:text-destructive flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" /> <span className="hidden sm:inline">Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-secondary/30 p-8 rounded-xl sticky top-24">
              <h2 className="text-xl font-bold mb-6">Order Summary</h2>
              
              <div className="space-y-4 mb-6">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</span>
                </div>
              </div>
              
              <Separator className="mb-6" />
              
              <div className="flex justify-between text-lg font-bold mb-8">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>

              <Button 
                size="lg" 
                className="w-full h-12 text-base" 
                onClick={() => setLocation("/checkout")}
              >
                Proceed to Checkout <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              
              <p className="text-xs text-center text-muted-foreground mt-4">
                Taxes calculated at checkout.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
