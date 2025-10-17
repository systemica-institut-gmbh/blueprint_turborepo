"use client";

import Link from "next/link";
import { Button, cn } from "@repo/ui";
import { Menu, X, ChevronLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import type { HeaderProps, MenuItem } from "./types";
import MenuContent from "./menu-content";

export function Header({ logo, logo2, menus, auth, className }: HeaderProps) {
  type MenuType = MenuItem;
  const [isSidebar, setSidebar] = useState(false);
  const pathname = usePathname();
  const [mobilePanel, setMobilePanel] = useState<null | MenuType>(null);
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    setSidebar(false);
    setMobilePanel(null);
  }, [pathname]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    handleScroll(); // Check on mount
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleMouseEnter = (menuName: string) => {
    setHoveredMenu(menuName);
  };

  const handleMouseLeave = () => {
    setHoveredMenu(null);
  };

  return (
    <>
      {/* Black backdrop overlay for desktop hover menus */}
      <div
        className={cn(
          "fixed inset-0 bg-black/95 z-40 transition-opacity duration-200 hidden lg:block",
          hoveredMenu ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      />

      <header
        className={cn(
          "sticky top-0 z-50 bg-background backdrop-blur-sm",
          isSidebar && "h-0",
          className
        )}
      >
        <div className="container mx-auto px-4 w-full">
          <div className="flex items-center justify-between h-14 w-full">
            {/* Logo - Left Side - Changes to icon when scrolled */}
            <Link
              href="/"
              className={cn(
                "flex items-center gap-2 transition-all duration-300",
                isSidebar && "lg:flex hidden"
              )}
            >
              {typeof (isScrolled && logo2 ? logo2 : logo) === "string" ? (
                <Image
                  src={(isScrolled && logo2 ? logo2 : logo) as string}
                  width={isScrolled ? 40 : 130}
                  height={40}
                  alt="logo"
                  className="transition-all duration-300"
                />
              ) : (
                isScrolled && logo2 ? logo2 : logo
              )}
            </Link>

            {/* Desktop Menu - Center/Right */}
            <ul className="hidden lg:flex items-center text-sm">
              {menus.map((menu) => (
                <li
                  key={menu.name}
                  onMouseEnter={() => (menu.content || menu.columns) && handleMouseEnter(menu.name)}
                  onMouseLeave={handleMouseLeave}
                >
                  {menu.href ? (
                    <Link
                      href={menu.href}
                      className={cn(
                        "py-2 px-4 tracking-wide transition-colors inline-block",
                        hoveredMenu === menu.name ? "font-bold text-primary" : "font-normal hover:text-primary"
                      )}
                      style={{ fontWeight: hoveredMenu === menu.name ? 700 : 400 }}
                    >
                      {menu.name}
                    </Link>
                  ) : (
                    <button
                      className={cn(
                        "py-2 px-4 tracking-wide transition-colors",
                        hoveredMenu === menu.name ? "font-bold text-primary" : "font-normal hover:text-primary"
                      )}
                      style={{ fontWeight: hoveredMenu === menu.name ? 700 : 400 }}
                    >
                      {menu.name}
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {/* Auth Buttons - Desktop */}
            {auth && (
              <div className="hidden lg:flex items-center gap-2 ml-4">
                <Button asChild variant="ghost" size="sm">
                  <Link href={auth.login.url}>{auth.login.title}</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href={auth.signup.url}>{auth.signup.title}</Link>
                </Button>
              </div>
            )}

            {/* Mobile Hamburger - Right Side */}
            {!isSidebar && (
              <Button
                size="icon"
                variant="outline"
                className="border-0 !bg-background lg:hidden"
                onClick={() => setSidebar(true)}
              >
                <Menu className="size-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Mega Menu Dropdown - Seamless Extension of Header */}
        {hoveredMenu && (
          <div
            className="hidden lg:block bg-black text-white"
            onMouseEnter={() => handleMouseEnter(hoveredMenu)}
            onMouseLeave={handleMouseLeave}
          >
            <div className="container mx-auto px-4 py-8">
              {menus.find((m) => m.name === hoveredMenu)?.content ? (
                menus.find((m) => m.name === hoveredMenu)?.content
              ) : menus.find((m) => m.name === hoveredMenu)?.columns ? (
                <MenuContent
                  columns={menus.find((m) => m.name === hoveredMenu)!.columns!}
                  className="mx-auto"
                />
              ) : null}
            </div>
          </div>
        )}

        {/* Mobile menu overlay */}
        <div
          className={cn(
            "fixed inset-0 z-[100] w-full h-screen bg-background transition-transform duration-300 ease-in-out lg:hidden overflow-hidden",
            isSidebar ? "translate-x-0" : "-translate-x-full"
          )}
          style={{ pointerEvents: isSidebar ? "auto" : "none" }}
        >
          {/* Top bar */}
          <div className="relative container mx-auto px-4 py-4 h-14">
            {(mobilePanel?.columns || mobilePanel?.content) && (
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setMobilePanel(null)}
                className="hover:bg-transparent absolute left-4 top-1/2 -translate-y-1/2"
              >
                <ChevronLeft style={{ width: "24px", height: "24px" }} />
              </Button>
            )}

            <Button
              size="icon"
              variant="ghost"
              onClick={() => {
                setSidebar(false);
                setMobilePanel(null);
              }}
              className="hover:bg-transparent absolute right-4 top-1/2 -translate-y-1/2"
            >
              <X style={{ width: "24px", height: "24px" }} />
            </Button>
          </div>

          {/* Sliding panels */}
          <div className="flex-1 relative h-[calc(100vh-calc(var(--spacing)*4))] overflow-hidden">
            <div
              className="flex w-full h-full transition-transform duration-300 ease-in-out"
              style={{
                transform: mobilePanel ? "translateX(-100vw)" : "translateX(0vw)",
              }}
            >
              {/* Main menu panel */}
              <div className="w-full flex-shrink-0 h-full overflow-y-auto">
                <ul className="flex flex-col gap-3 py-6 px-12">
                  {menus.map((menu) => (
                    <li key={menu.name}>
                      {menu.href && !menu.content && !menu.columns ? (
                        <Link
                          href={menu.href}
                          className="block text-2xl font-semibold text-left"
                          onClick={() => setSidebar(false)}
                        >
                          {menu.name}
                        </Link>
                      ) : (
                        <button
                          className="w-full text-left text-2xl font-semibold"
                          onClick={() => {
                            if (menu.content || menu.columns) {
                              setMobilePanel(menu);
                            } else if (menu.href) {
                              window.location.href = menu.href;
                              setSidebar(false);
                            }
                          }}
                        >
                          {menu.name}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              {/* Submenu panel */}
              <div className="w-full flex-shrink-0 h-full overflow-y-auto bg-background/90 backdrop-blur-lg">
                {mobilePanel && (
                  <div className="px-12 py-6">
                    {mobilePanel.content ? (
                      <div className="animate-in slide-in-from-right duration-300">
                        {mobilePanel.content}
                      </div>
                    ) : mobilePanel.columns ? (
                      <div className="animate-in slide-in-from-right duration-300">
                        <MenuContent
                          columns={mobilePanel.columns}
                          className="mx-auto"
                        />
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}