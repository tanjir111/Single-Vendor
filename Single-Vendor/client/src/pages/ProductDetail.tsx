import { useRoute } from "wouter";
import { useProduct } from "@/hooks/use-products";
import { useAddToCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Truck, ShieldCheck } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const id = parseInt(params?.id || "0");
  const { data: product, isLoading, error } = useProduct(id);
  const addToCart = useAddToCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  if (isLoading) {
    return (
      <div className="container px-4 py-12">
        <div className="grid md:grid-cols-2 gap-12">
          <Skeleton className="aspect-square w-full rounded-lg" />
          <div className="space-y-6">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container px-4 py-20 text-center">
        <h2 className="text-2xl font-bold">Product not found</h2>
      </div>
    );
  }

  const handleAddToCart = () => {
    addToCart.mutate({ productId: product.id, quantity });
  };

  const images = product.images.length > 0 ? product.images : ["https://placehold.co/600x600/f5f5f5/000000?text=LUMINA"];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container px-4 py-12">
        <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="aspect-[4/5] bg-secondary/30 rounded-lg overflow-hidden relative">
              <img 
                src={images[selectedImage]} 
                alt={product.name} 
                className="w-full h-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-4 overflow-x-auto pb-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`relative w-24 aspect-square rounded-md overflow-hidden border-2 transition-all ${selectedImage === idx ? 'border-primary' : 'border-transparent hover:border-primary/50'}`}
                  >
                    <img src={img} alt={`${product.name} ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <div className="mb-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
              {product.productType}
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">{product.name}</h1>
            
            <div className="flex items-center gap-4 mb-8">
              {product.discountPrice ? (
                <>
                  <span className="text-3xl font-semibold">${product.discountPrice}</span>
                  <span className="text-xl text-muted-foreground line-through">${product.price}</span>
                  <span className="bg-destructive/10 text-destructive text-sm font-bold px-2 py-1 rounded">
                    Save {Math.round(((Number(product.price) - Number(product.discountPrice)) / Number(product.price)) * 100)}%
                  </span>
                </>
              ) : (
                <span className="text-3xl font-semibold">${product.price}</span>
              )}
            </div>

            <p className="text-muted-foreground leading-relaxed text-lg mb-8">
              {product.description}
            </p>

            <Separator className="mb-8" />

            <div className="space-y-6">
              <div className="flex items-center gap-6">
                <span className="font-medium">Quantity</span>
                <div className="flex items-center border rounded-md">
                  <button 
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-3 hover:bg-secondary transition-colors"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <button 
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-3 hover:bg-secondary transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <Button 
                  size="lg" 
                  className="w-full h-14 text-lg" 
                  onClick={handleAddToCart}
                  disabled={addToCart.isPending}
                >
                  {addToCart.isPending ? "Adding..." : (
                    <>
                      <ShoppingBag className="mr-2 h-5 w-5" /> Add to Cart
                    </>
                  )}
                </Button>
                {product.stockQuantity < 5 && product.stockQuantity > 0 && (
                  <p className="text-sm text-destructive font-medium text-center">
                    Only {product.stockQuantity} items left in stock!
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-10 text-sm">
              <div className="flex flex-col gap-2 p-4 bg-secondary/30 rounded-lg">
                <Truck className="h-5 w-5 mb-1" />
                <span className="font-semibold">Free Shipping</span>
                <span className="text-muted-foreground text-xs">On orders over $150</span>
              </div>
              <div className="flex flex-col gap-2 p-4 bg-secondary/30 rounded-lg">
                <ShieldCheck className="h-5 w-5 mb-1" />
                <span className="font-semibold">Secure Checkout</span>
                <span className="text-muted-foreground text-xs">SSL Encrypted payment</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
