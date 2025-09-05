"use client";

import { ReactNode, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/app/lib/context/auth-context";

/**
 * Dashboard Layout Component
 *
 * This layout component wraps all dashboard pages and provides:
 * - Authentication-based route protection
 * - Persistent navigation header with user menu
 * - Loading states during authentication checks
 * - Automatic redirection for unauthenticated users
 * - Responsive design with mobile and desktop navigation
 * - Footer with copyright information
 *
 * The layout enforces authentication requirements and provides a consistent
 * UI structure across all dashboard pages.
 *
 * @param children - React components to render within the dashboard layout
 *
 * @example
 * ```tsx
 * <DashboardLayout>
 *   <YourDashboardPage />
 * </DashboardLayout>
 * ```
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  // Extract authentication state and methods from context
  const { user, signOut, loading } = useAuth();
  const router = useRouter();

  /**
   * Authentication guard effect
   *
   * Redirects unauthenticated users to login page.
   * Only runs after initial loading is complete to avoid
   * premature redirects during session verification.
   */
  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  /**
   * Handles user sign out and navigation
   *
   * This function:
   * - Signs out the user from Supabase Auth
   * - Clears authentication state
   * - Redirects to login page
   */
  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  // Show loading spinner while verifying authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <p>Loading user session...</p>
      </div>
    );
  }

  // Prevent flash of dashboard content before redirect
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Sticky navigation header */}
      <header className="border-b bg-white sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          {/* Brand/logo linking to main dashboard */}
          <Link href="/polls" className="text-xl font-bold text-slate-800">
            ALX Polly
          </Link>

          {/* Desktop navigation menu - hidden on mobile */}
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="/polls" className="text-slate-600 hover:text-slate-900">
              My Polls
            </Link>
            <Link
              href="/create"
              className="text-slate-600 hover:text-slate-900"
            >
              Create Poll
            </Link>
          </nav>
          {/* User actions section */}
          <div className="flex items-center space-x-4">
            {/* Primary call-to-action button */}
            <Button asChild>
              <Link href="/create">Create Poll</Link>
            </Button>

            {/* User profile dropdown menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-8 w-8 rounded-full"
                >
                  {/* User avatar with fallback */}
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={
                        user?.user_metadata?.avatar_url ||
                        "/placeholder-user.jpg"
                      }
                      alt={user?.email || "User"}
                    />
                    {/* Fallback shows first letter of email */}
                    <AvatarFallback>
                      {user?.email ? user.email[0].toUpperCase() : "U"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>

              {/* Dropdown menu content */}
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />

                {/* User profile and settings links */}
                <DropdownMenuItem>
                  <Link href="/profile" className="w-full">
                    Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/settings" className="w-full">
                    Settings
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {/* Sign out action */}
                <DropdownMenuItem onClick={handleSignOut}>
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main content area - flex-1 ensures it takes remaining space */}
      <main className="flex-1 container mx-auto px-4 py-6">{children}</main>

      {/* Footer with copyright information */}
      <footer className="border-t bg-white py-4">
        <div className="container mx-auto px-4 text-center text-sm text-slate-500">
          &copy; {new Date().getFullYear()} ALX Polly. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
