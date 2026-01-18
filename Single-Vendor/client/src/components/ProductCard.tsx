import { Product } from "@shared/schema";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAddToCart } from "@/hooks/use-cart";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const addToCart = useAddToCart();
  const mainImage = product.images[0] || "https://placehold.co/600x600/f5f5f5/000000?text=LUMINA";

  return (
    <Card className="group overflow-hidden border-none shadow-none bg-transparent">
      <CardContent className="p-0 relative aspect-[3/4] overflow-hidden bg-secondary/50">
        {product.discountPrice && (
          <Badge className="absolute top-3 right-3 z-10 bg-destructive text-destructive-foreground hover:bg-destructive">
            Sale
          </Badge>
        )}
        <Link href={`/products/${product.id}`}>
          <img 
            src={mainImage} 
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-pointer"
          />
        </Link>
        <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Button 
            className="w-full shadow-lg" 
            onClick={() => addToCart.mutate({ productId: product.id, quantity: 1 })}
            disabled={addToCart.isPending}
          >
            {addToCart.isPending ? "Adding..." : "Add to Bag"}
          </Button>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col items-start px-0 pt-4 gap-1">
        <Link href={`/products/${product.id}`} className="font-medium text-lg leading-tight hover:underline underline-offset-4 decoration-1">
          {product.name}
        </Link>
        <div className="flex items-center gap-2">
          {product.discountPrice ? (
            <>
              <span className="font-semibold text-destructive">${product.discountPrice}</span>
              <span className="text-muted-foreground line-through decoration-muted-foreground/50 text-sm">
                ${product.price}
              </span>
            </>
          ) : (
            <span className="font-semibold text-foreground/90">${product.price}</span>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
