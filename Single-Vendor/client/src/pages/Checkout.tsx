import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateOrder } from "@/hooks/use-orders";
import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

const checkoutSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Mobile number must be at least 10 digits"),
  address: z.string().min(10, "Please provide a complete address"),
  paymentMethod: z.literal("cod"),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

export default function Checkout() {
  const { user } = useAuth();
  const { data: cartItems } = useCart();
  const createOrder = useCreateOrder();
  const [, setLocation] = useLocation();

  const { register, handleSubmit, formState: { errors }, setValue } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      paymentMethod: "cod",
      name: user?.username || "", // Basic prefill, user table doesn't have name field currently
    }
  });

  // Redirect if cart empty
  useEffect(() => {
    if (cartItems && cartItems.length === 0) {
      setLocation("/cart");
    }
  }, [cartItems, setLocation]);

  const subtotal = cartItems?.reduce((sum, item) => {
    const price = item.product.discountPrice ? Number(item.product.discountPrice) : Number(item.product.price);
    return sum + (price * item.quantity);
  }, 0) || 0;
  
  const shipping = subtotal > 150 ? 0 : 15;
  const total = subtotal + shipping;

  const onSubmit = (data: CheckoutForm) => {
    createOrder.mutate(data, {
      onSuccess: () => setLocation("/profile"), // Redirect to orders page
    });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container px-4 py-12">
        <h1 className="text-3xl font-display font-bold mb-10 text-center">Secure Checkout</h1>
        
        <div className="grid lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
          {/* Form */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Shipping Details</CardTitle>
              </CardHeader>
              <CardContent>
                <form id="checkout-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" {...register("name")} placeholder="John Doe" />
                    {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" {...register("email")} placeholder="john@example.com" />
                    {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Mobile Number</Label>
                    <Input id="phone" {...register("phone")} placeholder="+1 234 567 8900" />
                    {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Shipping Address</Label>
                    <Textarea id="address" {...register("address")} placeholder="123 Main St, City, Country" rows={4} />
                    {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
                  </div>

                  <div className="space-y-4">
                    <Label>Payment Method</Label>
                    <div className="flex items-center space-x-2 border p-4 rounded-md bg-secondary/20">
                      <input 
                        type="radio" 
                        id="cod" 
                        value="cod" 
                        {...register("paymentMethod")} 
                        className="h-4 w-4 border-gray-300 text-primary focus:ring-primary"
                      />
                      <Label htmlFor="cod" className="font-normal cursor-pointer flex-1">
                        Cash on Delivery (COD)
                      </Label>
                    </div>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Summary */}
          <div>
            <Card className="bg-secondary/30 border-none shadow-none">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 mb-6">
                  {cartItems?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        {item.quantity}x {item.product.name}
                      </span>
                      <span>
                        ${((item.product.discountPrice ? Number(item.product.discountPrice) : Number(item.product.price)) * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
                
                <Separator className="mb-4" />
                
                <div className="space-y-2 mb-6">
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
                
                <div className="flex justify-between text-xl font-bold mb-8">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>

                <Button 
                  type="submit" 
                  form="checkout-form"
                  size="lg" 
                  className="w-full h-12 text-base"
                  disabled={createOrder.isPending}
                >
                  {createOrder.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...
                    </>
                  ) : (
                    "Place Order"
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
