# Lumina E-commerce

## Overview

Lumina is a single-vendor e-commerce web application built with a modern React frontend and Express.js backend. The platform enables a single seller to showcase and sell multiple product types (physical, digital, and services) through one online store. The application follows an MVP-first approach with clean, mobile-first design and focuses on core e-commerce functionality including product browsing, cart management, checkout with cash-on-delivery, and order tracking.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for client-side navigation (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (black & white minimal aesthetic)
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints defined in shared routes contract (`shared/routes.ts`)
- **Authentication**: Passport.js with local strategy, session-based auth using express-session
- **Session Storage**: PostgreSQL-backed sessions via connect-pg-simple
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Security**: bcryptjs for password hashing, express-rate-limit for login throttling

### Data Layer
- **Database**: PostgreSQL (required via DATABASE_URL environment variable)
- **Schema Definition**: Drizzle schema in `shared/schema.ts` with Zod integration via drizzle-zod
- **Migrations**: Drizzle Kit for schema migrations (output to `./migrations`)
- **Tables**: users, products, categories, cart_items, orders, order_items

### Shared Code Architecture
- **Monorepo Structure**: Client (`client/`), server (`server/`), and shared (`shared/`) directories
- **Type Safety**: Shared types and validation schemas between frontend and backend
- **API Contract**: Centralized route definitions with input/output schemas in `shared/routes.ts`

### Build System
- **Development**: TSX for running TypeScript server directly, Vite dev server for frontend with HMR
- **Production**: Custom build script using esbuild for server bundling, Vite for client
- **Path Aliases**: `@/` maps to client source, `@shared/` maps to shared directory

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Session Store**: PostgreSQL-backed session storage for authentication persistence

### Email (Planned)
- **Nodemailer**: Available in root dependencies for email verification and password reset functionality

### Third-Party Libraries
- **Radix UI**: Accessible component primitives for the UI
- **TanStack Query**: Server state management and caching
- **Framer Motion**: Animation library for smooth transitions
- **date-fns**: Date formatting utilities