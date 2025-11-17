"use client";

import Link from "next/link";
import { Button, cn } from "@repo/ui";
import { Menu, X, ChevronLeft } from "lucide-react";
import { useEffect, useState, useRef, useCallback, useMemo, memo } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import type { HeaderProps, MenuItem } from "./types";
import MenuContent from "./MenuContext";
import { MenuCTA } from "../menu-cta";

// Logo component with swap transition - Memoized for performance
const LogoComponent = memo(({ logo, logoIcon, scrolled }: { logo: React.ReactNode; logoIcon?: React.ReactNode; scrolled: boolean }) => {
  if (typeof logo === "string") {
    return (
      <div className="relative h-10 w-[130px]">
        {/* Logo 1 - Default state */}
        <Image
          src={logo}
          width={130}
          height={40}
          alt="logo"
          className={cn(
            "absolute left-0 top-0 w-full h-full transition-opacity duration-300 object-contain object-left",
            scrolled ? "opacity-0" : "opacity-100"
          )}
        />
        {/* Logo 2 - Scrolled state (if provided) */}
        {logoIcon && typeof logoIcon === "string" && (
          <Image
            src={logoIcon}
            width={130}
            height={40}
            alt="logo scrolled"
            className={cn(
              "absolute left-0 top-0 w-full h-full transition-opacity duration-300 object-contain object-left",
              scrolled ? "opacity-100" : "opacity-0"
            )}
          />
        )}
      </div>
    );
  }
  return logo;
});

LogoComponent.displayName = "LogoComponent";

export function Header({
  logo,
  logoIcon,
  menus,
  className,
  ctaContent,
  showCta = false,
  ctaInitialBgColor,
  ctaInitialTextColor,
  ctaFinalBgColor,
  ctaFinalTextColor,
  ctaLinkColor,
  ctaTransitionDelay,
}: HeaderProps) {
  type MenuType = MenuItem;
  const [isSidebar, setSidebar] = useState(false);
  const pathname = usePathname();
  const [mobilePanel, setMobilePanel] = useState<null | MenuType>(null);
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuScrolled, setMobileMenuScrolled] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setSidebar(false);
    setMobilePanel(null);
  }, [pathname]);

  useEffect(() => {
    if (!isSidebar) {
      setMobileMenuScrolled(false);
    }
  }, [isSidebar]);

  useEffect(() => {
    // Prevent body scroll when mobile menu is open
    if (isSidebar) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isSidebar]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    // Cleanup timeout on unmount
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const handleMobileMenuScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    setMobileMenuScrolled(target.scrollTop > 10);
  }, []);

  const handleMouseEnter = useCallback((menuName: string) => {
    // Clear any pending timeout
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredMenu(menuName);
  }, []);

  const handleMouseLeave = useCallback(() => {
    // Add delay before closing menu
    hoverTimeoutRef.current = setTimeout(() => {
      setHoveredMenu(null);
    }, 150);
  }, []);

  // Memoize the current hovered menu data to avoid repeated finds
  const currentHoveredMenu = useMemo(() => {
    return hoveredMenu ? menus.find((m) => m.name === hoveredMenu) : null;
  }, [hoveredMenu, menus]);

  return (
    <>
      {/* Blurred backdrop overlay for desktop hover menus */}
      <div
        className={cn(
          "fixed inset-0 backdrop-blur-sm bg-black/20 z-40 transition-opacity duration-200 hidden lg:block",
          hoveredMenu ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      />

      <header
        className={cn(
          "fixed top-0 w-full z-50 transition-all duration-300",
          hoveredMenu
            ? "bg-background backdrop-blur-xl shadow-sm"
            : "bg-background/40 backdrop-blur-md",
          isSidebar && "h-0",
          className
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="flex items-center justify-between h-14 w-full">
            {/* Logo - Left Side with scroll swap transition */}
            <Link
              href="/"
              className={cn(
                "flex items-center gap-2 flex-shrink-0",
                isSidebar && "lg:flex hidden"
              )}
            >
              <LogoComponent logo={logo} logoIcon={logoIcon} scrolled={isScrolled} />
            </Link>

            {/* Desktop Menu - Centered */}
            <nav className="hidden lg:flex items-center justify-center flex-1">
              <ul className="flex items-center text-sm font-inter">
                {menus.map((menu) => (
                  <li
                    key={menu.name}
                    onMouseEnter={() => (menu.content || menu.columns) && handleMouseEnter(menu.name)}
                    onMouseLeave={handleMouseLeave}
                  >
                    {menu.href ? (
                      <Link
                        href={menu.href}
                        className="relative inline-block hover:text-primary font-normal py-2 px-3 tracking-tighter transition-colors"
                      >
                        {/* Invisible bold text to prevent layout shift */}
                        <span className="invisible font-bold" aria-hidden="true">
                          {menu.name}
                        </span>
                        <span className="absolute inset-0 flex items-center justify-center">
                          {menu.name}
                        </span>
                      </Link>
                    ) : (
                      <button
                        className="relative inline-block hover:text-primary font-normal py-2 px-3 tracking-tighter transition-colors"
                      >
                        {/* Invisible bold text to prevent layout shift */}
                        <span className="invisible font-bold" aria-hidden="true">
                          {menu.name}
                        </span>
                        <span className="absolute inset-0 flex items-center justify-center">
                          {menu.name}
                        </span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            {/* Auth Buttons - Right Side */}
            <div className="hidden lg:flex items-center gap-2 flex-shrink-0">
              <Link href="/auth/signin">
                <Button variant="ghost" size="sm" className="font-inter font-normal tracking-tighter text-sm">
                  Anmelden
                </Button>
              </Link>
              <Link href="/auth/signup">
                <Button size="sm" className="font-inter font-normal tracking-tighter text-sm">
                  Registrieren
                </Button>
              </Link>
            </div>

            {/* Mobile Hamburger - Right Side */}
            {!isSidebar && (
              <Button
                size="icon"
                variant="ghost"
                className="lg:hidden"
                onClick={() => setSidebar(true)}
              >
                <Menu className="size-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Mega Menu Dropdown - Seamless Extension of Header */}
        {hoveredMenu && currentHoveredMenu && (
          <div
            className="hidden lg:block bg-background backdrop-blur-xl shadow-sm pt-4"
            onMouseEnter={() => handleMouseEnter(hoveredMenu)}
            onMouseLeave={handleMouseLeave}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
              {currentHoveredMenu.content ? (
                currentHoveredMenu.content
              ) : currentHoveredMenu.columns ? (
                <MenuContent
                  columns={currentHoveredMenu.columns}
                  className="mx-auto"
                />
              ) : null}
            </div>
          </div>
        )}

        {/* Mobile menu overlay */}
        <div
          className={cn(
            "fixed inset-0 z-[100] w-full h-screen transition-transform duration-300 ease-in-out lg:hidden overflow-hidden",
            isSidebar ? "translate-x-0" : "translate-x-full"
          )}
          style={{
            pointerEvents: isSidebar ? "auto" : "none",
            backgroundColor: "#ffffff",
            opacity: "1"
          }}
        >
          {/* Mobile Menu Top bar with logo on left */}
          <div className="relative w-full px-6 py-5 h-16 flex items-center justify-between" style={{ backgroundColor: "#ffffff" }}>
            {/* Left side: Back button OR Logo */}
            {(mobilePanel?.columns || mobilePanel?.content) ? (
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setMobilePanel(null)}
                className="rounded-full bg-gray-100/50 dark:bg-gray-800/30 hover:bg-gray-200/50 dark:hover:bg-gray-700/40 w-9 h-9 flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" style={{ color: '#000000' }} />
              </Button>
            ) : (
              <Link href="/" onClick={() => setSidebar(false)}>
                <LogoComponent logo={logo} logoIcon={logoIcon} scrolled={mobileMenuScrolled} />
              </Link>
            )}

            {/* Right side: Close button with circular background */}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => {
                setSidebar(false);
                setMobilePanel(null);
              }}
              className="rounded-full bg-gray-100/50 dark:bg-gray-800/30 hover:bg-gray-200/50 dark:hover:bg-gray-700/40 w-9 h-9 flex items-center justify-center"
            >
              <X className="w-5 h-5" style={{ color: '#000000' }} />
            </Button>
          </div>

          {/* Sliding panels with scroll detection */}
          <div
            className="flex-1 relative h-[calc(100vh-64px)] overflow-hidden"
            ref={mobileMenuRef}
            style={{ backgroundColor: "#ffffff" }}
          >
            <div
              className="flex w-full h-full transition-transform duration-300 ease-in-out"
              style={{
                transform: mobilePanel ? "translateX(-100vw)" : "translateX(0vw)",
                backgroundColor: "#ffffff"
              }}
            >
              {/* Main menu panel */}
              <div
                className="w-full flex-shrink-0 h-full overflow-y-auto"
                onScroll={handleMobileMenuScroll}
                style={{ backgroundColor: "#ffffff" }}
              >
                <div className="w-full px-6" style={{ backgroundColor: "#ffffff" }}>
                  <ul className="flex flex-col gap-1 py-4 font-inter">
                  {menus.map((menu) => (
                    <li key={menu.name}>
                      {menu.href && !menu.content && !menu.columns ? (
                        <Link
                          href={menu.href}
                          className="block text-2xl font-semibold text-left py-0.5"
                          style={{ color: "#000000" }}
                          onClick={() => setSidebar(false)}
                        >
                          {menu.name}
                        </Link>
                      ) : (
                        <button
                          className="w-full text-left text-2xl font-semibold py-0.5"
                          style={{ color: "#000000" }}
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

                  {/* Mobile Auth Links */}
                  <li className="mt-3">
                    <Link
                      href="/auth/signin"
                      className="block text-2xl font-semibold text-left py-0.5"
                      style={{ color: "#000000" }}
                      onClick={() => setSidebar(false)}
                    >
                      Anmelden
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/auth/signup"
                      className="block text-2xl font-semibold text-left py-0.5"
                      style={{ color: "#000000" }}
                      onClick={() => setSidebar(false)}
                    >
                      Registrieren
                    </Link>
                  </li>
                </ul>
                </div>
              </div>

              {/* Submenu panel */}
              <div
                className="w-full flex-shrink-0 h-full overflow-y-auto"
                onScroll={handleMobileMenuScroll}
                style={{ backgroundColor: "#ffffff" }}
              >
                {mobilePanel && (
                  <div className="w-full px-6 py-4 font-inter" style={{ backgroundColor: "#ffffff" }}>
                    {mobilePanel.content ? (
                      <div className="animate-in slide-in-from-right duration-300">
                        {mobilePanel.content}
                      </div>
                    ) : mobilePanel.columns ? (
                      <div className="animate-in slide-in-from-right duration-300">
                        <div className="flex flex-col space-y-5">
                          {mobilePanel.columns.map((column, idx) => (
                            <div key={idx} className="space-y-1">
                              <h3 className="text-[15px] leading-[22px] font-semibold tracking-tighter" style={{ color: "#000000" }}>{column.title}</h3>
                              <ul className="space-y-1">
                                {column.main.map((link, linkIdx) => (
                                  <li key={linkIdx}>
                                    <Link
                                      href={link.href}
                                      className="block text-[15px] leading-[22px] font-normal tracking-tighter py-0.5"
                                      style={{ color: "#666666" }}
                                      onClick={() => setSidebar(false)}
                                    >
                                      {link.name}
                                    </Link>
                                  </li>
                                ))}
                                {column.bottom && column.bottom.map((link, linkIdx) => (
                                  <li key={`bottom-${linkIdx}`}>
                                    <Link
                                      href={link.href}
                                      className="block text-[15px] leading-[22px] font-normal tracking-tighter py-0.5"
                                      style={{ color: "#666666" }}
                                      onClick={() => setSidebar(false)}
                                    >
                                      {link.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* MenuCTA - Fixed Overlay */}
      {showCta && ctaContent && (
        <MenuCTA
          content={ctaContent}
          initialBgColor={ctaInitialBgColor}
          initialTextColor={ctaInitialTextColor}
          finalBgColor={ctaFinalBgColor}
          finalTextColor={ctaFinalTextColor}
          linkColor={ctaLinkColor}
          transitionDelay={ctaTransitionDelay}
          className={cn(
            "transition-opacity duration-300",
            hoveredMenu && "opacity-0 pointer-events-none"
          )}
        />
      )}

      {/* Spacer to prevent content from appearing under fixed header + menu-cta */}
      <div className={cn(
        "w-full",
        showCta ? "h-[100px] md:h-[108px]" : "h-14"
      )} />
    </>
  );
}