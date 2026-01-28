import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { insertUserSchema } from "@shared/schema";
import { Chrome } from "lucide-react";

// Login Schema
const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Register Schema extends insertUserSchema but we use it directly
// We need to add a confirm password field for frontend validation usually, 
// but for simplicity matching backend schema here.

export default function Auth() {
  const [activeTab, setActiveTab] = useState("login");
  const { loginMutation, registerMutation, user } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  if (user) return null;

  const LoginForm = () => {
    const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof loginSchema>>({
      resolver: zodResolver(loginSchema),
    });

    return (
      <div className="space-y-4">
        <form onSubmit={handleSubmit((data) => loginMutation.mutate(data))} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="login-username">Username</Label>
            <Input id="login-username" {...register("username")} />
            {errors.username && <p className="text-sm text-destructive">{errors.username.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input id="login-password" type="password" {...register("password")} />
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
            {loginMutation.isPending ? "Logging in..." : "Login"}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
          </div>
        </div>

        <Button 
          variant="outline" 
          type="button" 
          className="w-full gap-2"
          onClick={() => window.location.href = "/api/login"}
        >
          <Chrome className="h-4 w-4" />
          Google
        </Button>
      </div>
    );
  };

  const RegisterForm = () => {
    const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof insertUserSchema>>({
      resolver: zodResolver(insertUserSchema),
    });

    return (
      <div className="space-y-4">
        <form onSubmit={handleSubmit((data) => registerMutation.mutate(data))} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="register-username">Username</Label>
            <Input id="register-username" {...register("username")} />
            {errors.username && <p className="text-sm text-destructive">{errors.username.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-email">Email</Label>
            <Input id="register-email" type="email" {...register("email")} />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-password">Password</Label>
            <Input id="register-password" type="password" {...register("password")} />
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={registerMutation.isPending}>
            {registerMutation.isPending ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
          </div>
        </div>

        <Button 
          variant="outline" 
          type="button" 
          className="w-full gap-2"
          onClick={() => window.location.href = "/api/login"}
        >
          <Chrome className="h-4 w-4" />
          Google
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-secondary/30 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-display">Welcome to Lumina</CardTitle>
          <CardDescription>
            Login or create an account to continue shopping.
            <div className="mt-2 p-2 bg-muted rounded-md text-xs text-left">
              <p className="font-semibold mb-1">Admin Demo Credentials:</p>
              <p>Username: <code className="bg-background px-1">admin</code></p>
              <p>Password: <code className="bg-background px-1">password123</code></p>
            </div>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <LoginForm />
            </TabsContent>
            <TabsContent value="register">
              <RegisterForm />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
