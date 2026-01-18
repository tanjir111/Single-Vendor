# Lumina E-commerce

## Overview

Lumina is a single-vendor e-commerce web application built with a modern React frontend and Express.js backend. The platform enables a single seller to showcase and sell multiple product types (physical, digital, services) through a minimalist, mobile-first online store. Core functionality includes product browsing with search/filter/sort, shopping cart management for both authenticated and guest users, and a checkout flow with order tracking.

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

### Key Third-Party Libraries
- **Radix UI**: Headless UI component primitives (dialogs, dropdowns, forms, etc.)
- **Lucide React**: Icon library
- **date-fns**: Date formatting utilities
- **Embla Carousel**: Carousel/slider functionality

### Replit-Specific Integrations
- **@replit/vite-plugin-runtime-error-modal**: Error overlay in development
- **@replit/vite-plugin-cartographer**: Development tooling (conditionally loaded)
- **@replit/vite-plugin-dev-banner**: Development environment indicator

### Authentication
- **Passport.js**: Authentication middleware with local (username/password) strategy
- **express-session**: Session management middleware