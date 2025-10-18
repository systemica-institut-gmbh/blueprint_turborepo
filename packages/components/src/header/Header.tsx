"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { Menu, X, ChevronLeft, User, UserPlus } from "lucide-react";
import { Button } from "@repo/ui/button";
import { cn } from "@repo/ui/utils";
import type { HeaderProps, MenuItem } from "./types";
import { MenuContent } from "./MenuContent";

export function Header({
  logo = "/assets/images/logo.svg",
  iconLogo = "/assets/images/logo-sm.svg",
  menus = [],
  showAuthButtons = true,
  ctaText = "Get Started",
  ctaHref = "/auth/signup",
  signInText = "Sign In",
  signInHref = "/auth/signin",
  className,
  scrollThreshold = 20,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isSidebar, setSidebar] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<MenuItem | null>(null);
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > scrollThreshold);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [scrollThreshold]);

  // Close mobile menu on route change (if using Next.js router)
  useEffect(() => {
    setSidebar(false);
    setMobilePanel(null);
  }, []);

  return (
    <>
      {/* Desktop/Tablet Header */}
      <header
        className={cn(
          "sticky top-0 z-50 transition-all duration-300 bg-background",
          isScrolled && "shadow-lg backdrop-blur-md bg-background/95 border-b border-border",
          className
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo and Mobile Menu Button */}
            <div className="flex items-center gap-4">
              <Button
                size="icon"
                variant="ghost"
                className="lg:hidden"
                onClick={() => setSidebar(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>

              <Link href="/" className="flex items-center">
                <Image
                  src={isScrolled ? iconLogo : logo}
                  width={isScrolled ? 40 : 130}
                  height={40}
                  alt="Logo"
                  className="transition-all duration-300"
                />
              </Link>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-1">
              {menus.map((menu) => (
                <div
                  key={menu.name}
                  className="relative"
                  onMouseEnter={() => setHoveredMenu(menu.name)}
                  onMouseLeave={() => setHoveredMenu(null)}
                >
                  {menu.href ? (
                    <Link
                      href={menu.href}
                      className="px-4 py-2 text-sm font-medium text-text-primary hover:text-primary transition-colors"
                    >
                      {menu.name}
                    </Link>
                  ) : (
                    <button className="px-4 py-2 text-sm font-medium text-text-primary hover:text-primary transition-colors">
                      {menu.name}
                    </button>
                  )}

                  {/* Dropdown Menu */}
                  {hoveredMenu === menu.name && (menu.columns || menu.content) && (
                    <div className="absolute left-0 top-full pt-2 w-screen -translate-x-1/3">
                      <div className="bg-background border border-border rounded-lg shadow-xl p-6 max-w-7xl mx-auto">
                        {menu.content ? (
                          menu.content
                        ) : menu.columns ? (
                          <MenuContent columns={menu.columns} />
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </nav>

            {/* Auth Buttons (Desktop) */}
            {showAuthButtons && (
              <div className="hidden lg:flex items-center gap-3">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={signInHref}>
                    <User className="h-4 w-4" />
                    {signInText}
                  </Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={ctaHref}>{ctaText}</Link>
                </Button>
              </div>
            )}

            {/* Mobile Auth Button */}
            {showAuthButtons && (
              <Button size="sm" variant="ghost" className="lg:hidden" asChild>
                <Link href={signInHref}>
                  <User className="h-5 w-5" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-[100] bg-background transition-transform duration-300 ease-in-out lg:hidden",
          isSidebar ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Mobile Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          {mobilePanel && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setMobilePanel(null)}
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
          )}

          <div className="flex-1" />

          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              setSidebar(false);
              setMobilePanel(null);
            }}
          >
            <X className="h-6 w-6" />
          </Button>
        </div>

        {/* Mobile Menu Content */}
        <div className="flex h-[calc(100vh-73px)] overflow-hidden">
          {/* Main Menu */}
          <div
            className={cn(
              "w-full flex-shrink-0 overflow-y-auto p-6 transition-transform duration-300",
              mobilePanel ? "-translate-x-full" : "translate-x-0"
            )}
          >
            <ul className="space-y-4">
              {menus.map((menu) => (
                <li key={menu.name}>
                  {menu.href && !menu.content && !menu.columns ? (
                    <Link
                      href={menu.href}
                      className="block text-2xl font-semibold text-text-primary"
                      onClick={() => setSidebar(false)}
                    >
                      {menu.name}
                    </Link>
                  ) : (
                    <button
                      className="w-full text-left text-2xl font-semibold text-text-primary"
                      onClick={() => setMobilePanel(menu)}
                    >
                      {menu.name}
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {/* Mobile Auth Buttons */}
            {showAuthButtons && (
              <div className="mt-8 space-y-3">
                <Button variant="outline" size="lg" className="w-full" asChild>
                  <Link href={signInHref}>
                    <User className="h-4 w-4" />
                    {signInText}
                  </Link>
                </Button>
                <Button size="lg" className="w-full" asChild>
                  <Link href={ctaHref}>{ctaText}</Link>
                </Button>
              </div>
            )}
          </div>

          {/* Submenu Panel */}
          <div
            className={cn(
              "w-full flex-shrink-0 overflow-y-auto p-6 transition-transform duration-300 absolute inset-0 bg-background",
              mobilePanel ? "translate-x-0" : "translate-x-full"
            )}
          >
            {mobilePanel && (
              <div className="animate-in slide-in-from-right duration-300">
                {mobilePanel.content ? (
                  mobilePanel.content
                ) : mobilePanel.columns ? (
                  <MenuContent columns={mobilePanel.columns} />
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}