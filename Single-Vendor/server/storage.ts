import { db } from "./db";
import {
  users, products, categories, orders, orderItems, cartItems,
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Category, type InsertCategory,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type CartItem, type InsertCartItem
} from "@shared/schema";
import { eq, like, desc, asc, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // Auth & User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByToken(token: string, type: "verification" | "reset"): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  incrementLoginAttempts(userId: number): Promise<void>;
  resetLoginAttempts(userId: number): Promise<void>;
  updateUser(id: number, updates: Partial<User>): Promise<User>;
  
  // Products
  getProducts(query?: { search?: string; categoryId?: string; sort?: string }): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product>;
  deleteProduct(id: number): Promise<void>;
  
  // Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  
  // Cart
  getCartItems(userId?: number, sessionId?: string): Promise<(CartItem & { product: Product })[]>;
  addToCart(item: InsertCartItem): Promise<CartItem>;
  updateCartItem(id: number, quantity: number): Promise<CartItem>;
  removeCartItem(id: number): Promise<void>;
  clearCart(userId?: number, sessionId?: string): Promise<void>;
  
  // Orders
  createOrder(order: InsertOrder): Promise<Order>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;
  getOrder(id: number): Promise<(Order & { items: (OrderItem & { product: Product })[] }) | undefined>;
  getOrders(userId?: number): Promise<Order[]>; // If userId is null, return all (admin) or just recent? Admin gets all.
  updateOrderStatus(id: number, status: string): Promise<Order>;
  
  // Admin only
  getUsers(): Promise<User[]>;

  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserByToken(token: string, type: "verification" | "reset"): Promise<User | undefined> {
    const field = type === "verification" ? users.verificationToken : users.resetToken;
    const [user] = await db.select().from(users).where(eq(field, token));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async incrementLoginAttempts(userId: number): Promise<void> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) return;

    const attempts = user.loginAttempts + 1;
    const updates: any = { loginAttempts: attempts };

    if (attempts >= 5) {
      const lockUntil = new Date();
      lockUntil.setMinutes(lockUntil.getMinutes() + 15);
      updates.lockUntil = lockUntil;
    }

    await db.update(users).set(updates).where(eq(users.id, userId));
  }

  async resetLoginAttempts(userId: number): Promise<void> {
    await db.update(users).set({ loginAttempts: 0, lockUntil: null }).where(eq(users.id, userId));
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User> {
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return updated;
  }

  async upsertUser(upsertUser: any): Promise<User> {
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.externalId, upsertUser.externalId));

    if (existing) {
      const [updated] = await db
        .update(users)
        .set({
          firstName: upsertUser.firstName,
          lastName: upsertUser.lastName,
          profileImageUrl: upsertUser.profileImageUrl,
        })
        .where(eq(users.id, existing.id))
        .returning();
      return updated;
    }

    const [newUser] = await db
      .insert(users)
      .values({
        username: upsertUser.username,
        email: upsertUser.email,
        externalId: upsertUser.externalId,
        firstName: upsertUser.firstName,
        lastName: upsertUser.lastName,
        profileImageUrl: upsertUser.profileImageUrl,
        password: "", // No password for external auth
        isAdmin: false,
        isVerified: true,
      })
      .returning();
    return newUser;
  }

  async getProducts(query?: { search?: string; categoryId?: string; sort?: string }): Promise<Product[]> {
    let q = db.select().from(products);
    
    if (query?.categoryId) {
      q.where(eq(products.categoryId, parseInt(query.categoryId)));
    }
    
    if (query?.search) {
      q.where(like(products.name, `%${query.search}%`));
    }

    if (query?.sort) {
      if (query.sort === 'price_asc') q.orderBy(asc(products.price));
      else if (query.sort === 'price_desc') q.orderBy(desc(products.price));
      else if (query.sort === 'newest') q.orderBy(desc(products.createdAt));
    } else {
      q.orderBy(desc(products.createdAt));
    }

    return await q;
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, updates: Partial<InsertProduct>): Promise<Product> {
    const [updated] = await db.update(products).set(updates).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async getCartItems(userId?: number, sessionId?: string): Promise<(CartItem & { product: Product })[]> {
    const whereClause = userId ? eq(cartItems.userId, userId) : eq(cartItems.sessionId, sessionId!);

    const results = await db.select({
      id: cartItems.id,
      userId: cartItems.userId,
      sessionId: cartItems.sessionId,
      productId: cartItems.productId,
      quantity: cartItems.quantity,
      product: products,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(whereClause);

    return results as (CartItem & { product: Product })[];
  }

  async addToCart(item: InsertCartItem): Promise<CartItem> {
    // Check if item exists
    const whereClause = item.userId 
      ? sql`${cartItems.userId} = ${item.userId} AND ${cartItems.productId} = ${item.productId}`
      : sql`${cartItems.sessionId} = ${item.sessionId} AND ${cartItems.productId} = ${item.productId}`;

    const [existing] = await db.select().from(cartItems).where(whereClause);

    if (existing) {
      const [updated] = await db.update(cartItems)
        .set({ quantity: existing.quantity + (item.quantity || 1) })
        .where(eq(cartItems.id, existing.id))
        .returning();
      return updated;
    }

    const [newItem] = await db.insert(cartItems).values(item).returning();
    return newItem;
  }

  async updateCartItem(id: number, quantity: number): Promise<CartItem> {
    const [updated] = await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, id)).returning();
    return updated;
  }

  async removeCartItem(id: number): Promise<void> {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  }

  async clearCart(userId?: number, sessionId?: string): Promise<void> {
    const whereClause = userId ? eq(cartItems.userId, userId) : eq(cartItems.sessionId, sessionId!);
    await db.delete(cartItems).where(whereClause);
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async createOrderItem(item: InsertOrderItem): Promise<OrderItem> {
    const [newItem] = await db.insert(orderItems).values(item).returning();
    return newItem;
  }

  async getOrder(id: number): Promise<(Order & { items: (OrderItem & { product: Product })[] }) | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;

    const items = await db.select({
      id: orderItems.id,
      orderId: orderItems.orderId,
      productId: orderItems.productId,
      quantity: orderItems.quantity,
      price: orderItems.price,
      product: products,
    })
    .from(orderItems)
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, id));

    return { ...order, items } as (Order & { items: (OrderItem & { product: Product })[] });
  }

  async getOrders(userId?: number): Promise<Order[]> {
    if (userId) {
      return await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
    }
    // Admin gets all with user info
    return await db.query.orders.findMany({
      with: {
        user: true,
      },
      orderBy: [desc(orders.createdAt)],
    }) as any;
  }

  async updateOrderStatus(id: number, status: string): Promise<Order> {
    const [updated] = await db.update(orders).set({ orderStatus: status }).where(eq(orders.id, id)).returning();
    return updated;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }
}

export const storage = new DatabaseStorage();
