import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { useProducts, useCreateProduct, useDeleteProduct, useCategories } from "@/hooks/use-products";
import { useOrders, useUpdateOrderStatus } from "@/hooks/use-orders";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertProductSchema, InsertProduct } from "@shared/schema";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trash2, Plus, Package, ShoppingCart, Users, Shield, ShieldOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { User } from "@shared/schema";

export default function Admin() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { data: products } = useProducts();
  const { data: orders } = useOrders(); 
  const { data: categories } = useCategories();
  const deleteProduct = useDeleteProduct();
  const createProduct = useCreateProduct();
  const updateOrderStatus = useUpdateOrderStatus();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const { toast } = useToast();

  const handleStatusChange = (orderId: number, status: string) => {
    updateOrderStatus.mutate({ id: orderId, status });
    toast({
      title: "Status updated",
      description: `Order #${orderId} is now ${status}`,
    });
  };

  const filteredOrders = orders?.filter(order => 
    orderStatusFilter === "all" || order.orderStatus === orderStatusFilter
  );

  const form = useForm<InsertProduct>({
    resolver: zodResolver(insertProductSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "0",
      images: [],
      stockQuantity: 0,
      productType: "physical",
      status: "active"
    }
  });

  if (authLoading) return null;

  if (!user || !user.isAdmin) {
    setLocation("/");
    return null;
  }

  const onSubmitProduct = (data: InsertProduct) => {
    // Ensure images is array
    const formattedData = {
      ...data,
      images: Array.isArray(data.images) ? data.images : [data.images]
    };
    
    createProduct.mutate(formattedData, {
      onSuccess: () => {
        setIsDialogOpen(false);
        form.reset();
      }
    });
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container px-4 py-12">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-display font-bold">Admin Dashboard</h1>
          <Button onClick={() => setLocation("/")} variant="outline">Exit Admin</Button>
        </div>

        <Tabs defaultValue="products">
          <TabsList className="mb-8">
            <TabsTrigger value="products">
              <Package className="mr-2 h-4 w-4" /> Products
            </TabsTrigger>
            <TabsTrigger value="categories">
              <Package className="mr-2 h-4 w-4" /> Categories
            </TabsTrigger>
            <TabsTrigger value="orders">
              <ShoppingCart className="mr-2 h-4 w-4" /> Orders
            </TabsTrigger>
            <TabsTrigger value="admins">
              <Users className="mr-2 h-4 w-4" /> Admins
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <div className="flex justify-end mb-4">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button><Plus className="mr-2 h-4 w-4" /> Add Product</Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Add New Product</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={form.handleSubmit(onSubmitProduct)} className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Name</Label>
                        <Input {...form.register("name")} />
                        {form.formState.errors.name && <p className="text-red-500 text-xs">{form.formState.errors.name.message}</p>}
                      </div>
                      <div className="space-y-2">
                        <Label>Price</Label>
                        <Input type="number" step="0.01" {...form.register("price")} />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea {...form.register("description")} />
                    </div>

                    <div className="space-y-2">
                      <Label>Image URL (Single URL for MVP)</Label>
                      <Input 
                        placeholder="https://..." 
                        {...form.register("images.0" as any)} 
                      />
                      <p className="text-xs text-muted-foreground">Use a Unsplash URL or placeholder</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Stock</Label>
                        <Input type="number" {...form.register("stockQuantity", { valueAsNumber: true })} />
                      </div>
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select 
                          onValueChange={(value) => form.setValue("categoryId", parseInt(value))}
                          defaultValue={form.getValues("categoryId")?.toString()}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select Category" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories?.map((category) => (
                              <SelectItem key={category.id} value={category.id.toString()}>
                                {category.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-2">
                        <Label>Discount Price (Optional)</Label>
                        <Input type="number" step="0.01" {...form.register("discountPrice")} />
                      </div>
                    </div>

                    <Button type="submit" className="w-full" disabled={createProduct.isPending}>
                      {createProduct.isPending ? "Creating..." : "Create Product"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Stock</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products?.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>{product.id}</TableCell>
                      <TableCell className="font-medium">{product.name}</TableCell>
                      <TableCell>${product.price}</TableCell>
                      <TableCell>{product.stockQuantity}</TableCell>
                      <TableCell>
                        <Badge variant={product.status === 'active' ? 'default' : 'secondary'}>
                          {product.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => deleteProduct.mutate(product.id)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="categories">
            <CategoryManagement />
          </TabsContent>

          <TabsContent value="orders">
            <div className="flex justify-end mb-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="status-filter" className="text-sm font-medium">Filter by Status:</Label>
                <Select value={orderStatusFilter} onValueChange={setOrderStatusFilter}>
                  <SelectTrigger id="status-filter" className="w-[180px]">
                    <SelectValue placeholder="All Statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="shipped">Shipped</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders?.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>#{order.id}</TableCell>
                      <TableCell>{order.guestName || "User"}</TableCell>
                      <TableCell className="max-w-[150px] truncate">{order.guestEmail || (order as any).user?.email || "N/A"}</TableCell>
                      <TableCell>{order.phone}</TableCell>
                      <TableCell>${order.totalPrice}</TableCell>
                      <TableCell>
                        <Select 
                          defaultValue={order.orderStatus} 
                          onValueChange={(value) => handleStatusChange(order.id, value)}
                        >
                          <SelectTrigger className="w-[130px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="processing">Processing</SelectItem>
                            <SelectItem value="shipped">Shipped</SelectItem>
                            <SelectItem value="delivered">Delivered</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="admins">
            <AdminManagement />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function CategoryManagement() {
  const { toast } = useToast();
  const { data: categories, isLoading } = useCategories();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState("");

  const createCategoryMutation = useMutation({
    mutationFn: async (categoryName: string) => {
      const res = await apiRequest("POST", "/api/categories", { 
        name: categoryName,
        slug: categoryName.toLowerCase().replace(/ /g, '-')
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({ title: "Success", description: "Category created successfully" });
      setIsDialogOpen(false);
      setName("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) return <div>Loading categories...</div>;

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Add Category</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Category</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Category Name</Label>
                <Input 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Home Decor"
                />
              </div>
              <Button 
                onClick={() => createCategoryMutation.mutate(name)} 
                className="w-full"
                disabled={!name || createCategoryMutation.isPending}
              >
                {createCategoryMutation.isPending ? "Creating..." : "Create Category"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories?.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.id}</TableCell>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{c.slug}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function AdminManagement() {
  const { toast } = useToast();
  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: [api.admin.listUsers.path],
  });

  const toggleAdminMutation = useMutation({
    mutationFn: async (userId: number) => {
      await apiRequest("POST", buildUrl(api.admin.toggleAdmin.path, { id: userId }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.admin.listUsers.path] });
      toast({ title: "Success", description: "Admin status updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  if (isLoading) return <div>Loading users...</div>;

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Username</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users?.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-medium">{u.username}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>
                <Badge variant={u.isAdmin ? "default" : "secondary"}>
                  {u.isAdmin ? "Admin" : "User"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleAdminMutation.mutate(u.id)}
                  disabled={toggleAdminMutation.isPending}
                >
                  {u.isAdmin ? (
                    <><ShieldOff className="mr-2 h-4 w-4" /> Revoke Admin</>
                  ) : (
                    <><Shield className="mr-2 h-4 w-4" /> Grant Admin</>
                  )}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
