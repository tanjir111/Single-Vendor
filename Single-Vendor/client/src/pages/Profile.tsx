import { useOrders, useCancelOrder } from "@/hooks/use-orders";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Loader2, Package, XCircle, Key } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import { useState } from "react";

export default function Profile() {
  const { user, isLoading: authLoading } = useAuth();
  const { data: orders, isLoading: ordersLoading } = useOrders();
  const cancelOrder = useCancelOrder();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    }
  });

  if (authLoading) return null;

  if (!user) {
    setLocation("/auth");
    return null;
  }

  const onChangePassword = async (data: any) => {
    if (data.newPassword !== data.confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
      return;
    }

    try {
      const res = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        toast({ title: "Success", description: "Password changed successfully" });
        setIsChangingPassword(false);
        reset();
      } else {
        const error = await res.json();
        toast({ title: "Error", description: error.message, variant: "destructive" });
      }
    } catch (err) {
      toast({ title: "Error", description: "An unexpected error occurred", variant: "destructive" });
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'delivered': return 'bg-green-500 hover:bg-green-600';
      case 'processing': return 'bg-blue-500 hover:bg-blue-600';
      case 'cancelled': return 'bg-red-500 hover:bg-red-600';
      default: return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  const handleCancel = (id: number) => {
    if (confirm("Are you sure you want to cancel this order?")) {
      cancelOrder.mutate(id);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container px-4 py-12">
        <h1 className="text-3xl font-display font-bold mb-2">My Account</h1>
        <p className="text-muted-foreground mb-10">Welcome back, {user.username}</p>

        <div className="grid lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1 space-y-6">
             <Card>
               <CardHeader>
                 <CardTitle>Account Details</CardTitle>
               </CardHeader>
               <CardContent>
                 <div className="flex items-center gap-3 mb-4">
                   <div className="h-12 w-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold uppercase">
                     {user.username.substring(0, 2)}
                   </div>
                   <div>
                     <p className="font-medium">{user.username}</p>
                     <p className="text-xs text-muted-foreground">Member since {new Date().getFullYear()}</p>
                   </div>
                 </div>
                 <Button 
                   variant="outline" 
                   className="w-full gap-2" 
                   onClick={() => setIsChangingPassword(!isChangingPassword)}
                 >
                   <Key className="h-4 w-4" />
                   {isChangingPassword ? "Cancel" : "Change Password"}
                 </Button>
               </CardContent>
             </Card>

             {isChangingPassword && (
               <Card>
                 <CardHeader>
                   <CardTitle className="text-lg">Change Password</CardTitle>
                   <CardDescription>Update your account security</CardDescription>
                 </CardHeader>
                 <CardContent>
                   <form onSubmit={handleSubmit(onChangePassword)} className="space-y-4">
                     <div className="space-y-2">
                       <Label>Current Password</Label>
                       <Input type="password" {...register("currentPassword")} required />
                     </div>
                     <div className="space-y-2">
                       <Label>New Password</Label>
                       <Input type="password" {...register("newPassword")} required />
                     </div>
                     <div className="space-y-2">
                       <Label>Confirm New Password</Label>
                       <Input type="password" {...register("confirmPassword")} required />
                     </div>
                     <Button type="submit" className="w-full" disabled={isSubmitting}>
                       {isSubmitting ? "Updating..." : "Update Password"}
                     </Button>
                   </form>
                 </CardContent>
               </Card>
             )}
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-xl font-bold mb-6">Order History</h2>
            
            {ordersLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : !orders || orders.length === 0 ? (
              <Card className="text-center py-12">
                <CardContent>
                  <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No orders yet</h3>
                  <p className="text-muted-foreground">You haven't placed any orders yet.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <Card key={order.id} className="overflow-hidden">
                    <CardHeader className="bg-secondary/30 py-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <CardTitle className="text-base">Order #{order.id}</CardTitle>
                          <CardDescription>
                            Placed on {order.createdAt ? format(new Date(order.createdAt), "PPP") : "Unknown date"}
                          </CardDescription>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-bold">${order.totalPrice}</span>
                          <Badge className={getStatusColor(order.orderStatus)}>
                            {order.orderStatus}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="text-sm">
                        <p><span className="font-medium">Shipping to:</span> {order.address}</p>
                        <p><span className="font-medium">Payment:</span> {order.paymentMethod.toUpperCase()}</p>
                      </div>
                      {order.orderStatus === 'pending' && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground gap-2"
                          onClick={() => handleCancel(order.id)}
                          disabled={cancelOrder.isPending}
                        >
                          <XCircle className="h-4 w-4" />
                          Cancel Order
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
