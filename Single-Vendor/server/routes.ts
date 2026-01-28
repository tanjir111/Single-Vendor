import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { api } from "@shared/routes";
import { z } from "zod";
import crypto from "crypto";
import bcrypt from "bcryptjs";

import { setupAuth as setupReplitAuth, registerAuthRoutes } from "./replit_integrations/auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth (Passport)
  setupAuth(app);
  
  // Setup Replit Auth (for Google login)
  await setupReplitAuth(app);
  registerAuthRoutes(app);

  // RBAC Middleware
  const isAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated() && (req.user as any).isAdmin) {
      return next();
    }
    res.status(403).json({ message: "Admin access required" });
  };

  const isVerified = (req: Request, res: Response, next: NextFunction) => {
    if (req.isAuthenticated() && (req.user as any).isVerified) {
      return next();
    }
    res.status(403).json({ message: "Email verification required" });
  };

  // Auth Extras
  app.post("/api/verify-email", async (req, res) => {
    const { token } = req.body;
    const user = await storage.getUserByToken(token, "verification");
    if (!user) return res.status(400).json({ message: "Invalid or expired token" });

    await storage.updateUser(user.id, { isVerified: true, verificationToken: null });
    res.json({ message: "Email verified successfully. You can now log in." });
  });

  app.post("/api/forgot-password", async (req, res) => {
    const { email } = req.body;
    const user = await storage.getUserByEmail(email); // Need helper
    if (!user) return res.json({ message: "If that email exists, a reset link has been sent" });

    const token = crypto.randomBytes(32).toString("hex");
    const expiry = new Date();
    expiry.setHours(expiry.getHours() + 1);

    await storage.updateUser(user.id, { resetToken: token, resetTokenExpiry: expiry });
    // In real app, send email with token
    console.log(`Password reset token for ${email}: ${token}`);
    res.json({ message: "If that email exists, a reset link has been sent" });
  });

  app.post("/api/change-password", async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const { currentPassword, newPassword } = req.body;
    
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters" });
    }

    const user = req.user as any;
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(400).json({ message: "Incorrect current password" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await storage.updateUser(user.id, { password: hashedPassword });
    res.json({ message: "Password changed successfully" });
  });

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

  app.post(api.products.create.path, isAdmin, async (req, res) => {
    try {
      const input = api.products.create.input.parse(req.body);
      const product = await storage.createProduct(input);
      res.status(201).json(product);
    } catch (e) {
      res.status(400).json(e);
    }
  });

  app.patch(api.products.update.path, isAdmin, async (req, res) => {
    try {
      const input = api.products.update.input.parse(req.body);
      const product = await storage.updateProduct(parseInt(req.params.id), input);
      res.json(product);
    } catch (e) {
      res.status(400).json(e);
    }
  });

  app.delete(api.products.delete.path, isAdmin, async (req, res) => {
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
  
  app.patch(api.orders.updateStatus.path, isAdmin, async (req, res) => {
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

  // Admin Management
  app.get(api.admin.listUsers.path, isAdmin, async (req, res) => {
    const users = await storage.getUsers();
    // Sanitize
    const sanitizedUsers = users.map(u => {
      const { password, ...user } = u;
      return user;
    });
    res.json(sanitizedUsers);
  });

  app.post(api.admin.toggleAdmin.path, isAdmin, async (req, res) => {
    const userId = parseInt(req.params.id);
    const user = await storage.getUser(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    // Prevent self-demotion to ensure at least one admin exists
    if (user.id === (req.user as any).id && user.isAdmin) {
      return res.status(400).json({ message: "Cannot remove your own admin status" });
    }

    const updatedUser = await storage.updateUser(userId, { isAdmin: !user.isAdmin });
    res.json(updatedUser);
  });

  // Seed Data
  await seed().catch(console.error);

  return httpServer;
}

async function seed() {
  const admin = await storage.getUserByUsername("admin");
  if (!admin) {
    console.log("Seeding database...");
    const hashedPassword = await bcrypt.hash("password123", 10);
    await storage.createUser({
      username: "admin",
      email: "admin@example.com",
      password: hashedPassword,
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
    
    // Additional Admin Account
    const secondaryAdmin = await storage.getUserByUsername("staff_admin");
    if (!secondaryAdmin) {
      const hashedStaffPassword = await bcrypt.hash("staffPassword123", 10);
      await storage.createUser({
        username: "staff_admin",
        email: "staff@example.com",
        password: hashedStaffPassword,
        isAdmin: true,
      });
      console.log("Created secondary admin: staff_admin");
    }
    console.log("Seeding complete.");
  }
}
