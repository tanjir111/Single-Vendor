import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth (Passport)
  setupAuth(app);

  // Products
  app.get(api.products.list.path, async (req, res) => {
    const products = await storage.getProducts(req.query as any);
    res.json(products);
  });

  app.get(api.products.get.path, async (req, res) => {
    const product = await storage.getProduct(parseInt(req.params.id));
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  });

  app.post(api.products.create.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.products.create.input.parse(req.body);
      const product = await storage.createProduct(input);
      res.status(201).json(product);
    } catch (e) {
      res.status(400).json(e);
    }
  });

  app.patch(api.products.update.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.products.update.input.parse(req.body);
      const product = await storage.updateProduct(parseInt(req.params.id), input);
      res.json(product);
    } catch (e) {
      res.status(400).json(e);
    }
  });

  app.delete(api.products.delete.path, async (req, res) => {
    if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.status(401).json({ message: "Unauthorized" });
    await storage.deleteProduct(parseInt(req.params.id));
    res.status(204).send();
  });

  // Categories
  app.get(api.categories.list.path, async (req, res) => {
    const categories = await storage.getCategories();
    res.json(categories);
  });

  // Cart
  app.get(api.cart.get.path, async (req, res) => {
    const userId = (req.user as any)?.id;
    const sessionId = req.sessionID;
    const items = await storage.getCartItems(userId, sessionId);
    res.json(items);
  });

  app.post(api.cart.addItem.path, async (req, res) => {
    const userId = (req.user as any)?.id;
    const sessionId = req.sessionID;
    const input = api.cart.addItem.input.parse(req.body);
    
    const item = await storage.addToCart({
      ...input,
      userId,
      sessionId: userId ? null : sessionId,
    });
    res.json(item);
  });

  app.patch(api.cart.updateItem.path, async (req, res) => {
    const input = api.cart.updateItem.input.parse(req.body);
    const item = await storage.updateCartItem(parseInt(req.params.id), input.quantity);
    res.json(item);
  });

  app.delete(api.cart.removeItem.path, async (req, res) => {
    await storage.removeCartItem(parseInt(req.params.id));
    res.status(204).send();
  });

  // Orders
  app.post(api.orders.create.path, async (req, res) => {
    try {
      const input = api.orders.create.input.parse(req.body);
      const userId = (req.user as any)?.id;
      const sessionId = req.sessionID;
      
      // Get cart items
      const cartItems = await storage.getCartItems(userId, sessionId);
      if (cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }

      const totalPrice = cartItems.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0);

      // Create Order
      const order = await storage.createOrder({
        userId,
        guestName: input.name,
        guestEmail: input.email,
        phone: input.phone,
        address: input.address,
        totalPrice: totalPrice.toString(),
        paymentMethod: input.paymentMethod,
      });

      // Create Order Items
      for (const item of cartItems) {
        await storage.createOrderItem({
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.product.price,
        });
      }

      // Clear Cart
      await storage.clearCart(userId, sessionId);

      res.status(201).json(order);
    } catch (e) {
      console.error(e);
      res.status(400).json(e);
    }
  });

  app.get(api.orders.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    const userId = user.isAdmin ? undefined : user.id;
    const orders = await storage.getOrders(userId);
    res.json(orders);
  });

  app.get(api.orders.get.path, async (req, res) => {
    // Public for now (simplified tracking) or protected
    const order = await storage.getOrder(parseInt(req.params.id));
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json(order);
  });
  
  app.patch(api.orders.updateStatus.path, async (req, res) => {
     if (!req.isAuthenticated() || !(req.user as any).isAdmin) return res.status(401).json({ message: "Unauthorized" });
     const input = api.orders.updateStatus.input.parse(req.body);
     const order = await storage.updateOrderStatus(parseInt(req.params.id), input.status);
     res.json(order);
  });

  app.post(api.orders.cancel.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    const orderId = parseInt(req.params.id);
    const order = await storage.getOrder(orderId);
    
    if (!order) return res.status(404).json({ message: "Order not found" });
    
    // Check ownership
    if (!user.isAdmin && order.userId !== user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    // Only allow cancellation if pending
    if (order.orderStatus !== "pending") {
      return res.status(400).json({ message: "Order cannot be cancelled at this stage" });
    }

    const updatedOrder = await storage.updateOrderStatus(orderId, "cancelled");
    res.json(updatedOrder);
  });

  // Seed Data
  await seed();

  return httpServer;
}

async function seed() {
  const users = await storage.getUserByUsername("admin");
  if (!users) {
    console.log("Seeding database...");
    await storage.createUser({
      username: "admin",
      password: "password123", // In real app, hash this!
      isAdmin: true,
    });
    
    // Categories
    const electronics = await storage.createCategory({ name: "Electronics", slug: "electronics" });
    const clothing = await storage.createCategory({ name: "Clothing", slug: "clothing" });

    // Products
    await storage.createProduct({
      name: "Wireless Headphones",
      description: "High quality noise cancelling headphones.",
      price: "99.99",
      images: ["https://placehold.co/600x400?text=Headphones"],
      categoryId: electronics.id,
      stockQuantity: 10,
      productType: "physical",
    });

    await storage.createProduct({
      name: "T-Shirt",
      description: "Comfortable cotton t-shirt.",
      price: "19.99",
      images: ["https://placehold.co/600x400?text=T-Shirt"],
      categoryId: clothing.id,
      stockQuantity: 50,
      productType: "physical",
    });
    
    await storage.createProduct({
      name: "Digital Art Pack",
      description: "Collection of 4k wallpapers.",
      price: "5.00",
      images: ["https://placehold.co/600x400?text=Art+Pack"],
      categoryId: electronics.id, // Just using category for simplicity
      stockQuantity: 999,
      productType: "digital",
    });
    console.log("Seeding complete.");
  }
}
