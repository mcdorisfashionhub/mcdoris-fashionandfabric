"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import Emblem from "./Emblem";
import TopBar from "./TopBar";
import SearchBox from "./SearchBox";
import CartLink from "./CartLink";
import AccountLink from "./AccountLink";
import { PAYMENTS_ENABLED } from "../lib/settings";

export default function Header() {
  const pathname = usePathname();
  const isHome = pathname === "/";

  const [open, setOpen] = useState(false); // phone menu
  const [catsOpen, setCatsOpen] = useState(false); // categories inside phone menu
  const [deskCatsOpen, setDeskCatsOpen] = useState(false); // categories on bigger screens
  const [categories, setCategories] = useState<string[]>([]);
  const deskCatsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => setCategories([]));
  }, []);

  // Close everything when the page changes
  useEffect(() => {
    setOpen(false);
    setCatsOpen(false);
    setDeskCatsOpen(false);
  }, [pathname]);

  // Stop the page behind from scrolling while the phone menu is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Close the bigger-screen dropdown when you tap or click outside it
  useEffect(() => {
    function onOutside(e: MouseEvent | TouchEvent) {
      if (
        deskCatsRef.current &&
        !deskCatsRef.current.contains(e.target as Node)
      ) {
        setDeskCatsOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, []);

  const linkClass = (href: string) =>
    `text-brand hover:opacity-80 ${
      pathname === href ? "underline underline-offset-4" : ""
    }`;

  const phoneLink = (href: string) =>
    `block border-b border-line py-4 text-lg ${
      pathname === href ? "font-semibold text-brand" : "text-brand"
    }`;

  // The ☰ button on the phone bar
  const menuButton = (
    <button
      type="button"
      aria-label="Open menu"
      onClick={() => setOpen(true)}
      className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-xl text-brand"
    >
      ☰
    </button>
  );

  return (
    <>
      {/* Contact strip: scrolls away with the page */}
      <TopBar />

      {/* On a phone's homepage the header scrolls away; everywhere else it sticks */}
      <header
        className={`${
          isHome ? "relative md:sticky" : "sticky"
        } top-0 z-50 bg-white`}
      >
        {/* ===== PHONE BAR ===== */}
        <div className="relative flex flex-col items-center gap-1 px-4 pb-3 pt-3 md:hidden">
          {isHome && <Emblem className="h-20 w-20" />}
          <Logo />
          <div
            className={`absolute right-4 flex items-center gap-2 ${
              isHome ? "top-3" : "top-1/2 -translate-y-1/2"
            }`}
          >
            {PAYMENTS_ENABLED && <CartLink />}
            {menuButton}
          </div>
        </div>

        {/* ===== PHONE MENU (full screen) ===== */}
        {open && (
          <div className="fixed inset-0 z-[60] overflow-y-auto bg-white px-4 pb-10 md:hidden">
            <div className="flex h-16 items-center justify-between">
              <Logo />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-md border border-line text-xl text-brand"
              >
                ✕
              </button>
            </div>

            <div className="py-4">
              <SearchBox />
            </div>

            <nav>
              <Link href="/" className={phoneLink("/")}>
                Home
              </Link>
              <Link href="/about" className={phoneLink("/about")}>
                About Us
              </Link>

              {/* Categories: closed until you tap */}
              <button
                type="button"
                aria-expanded={catsOpen}
                onClick={() => setCatsOpen((v) => !v)}
                className="flex w-full items-center justify-between border-b border-line py-4 text-left text-lg text-brand"
              >
                <span>Product Category</span>
                <span>{catsOpen ? "⌃" : "⌄"}</span>
              </button>
              {catsOpen && (
                <div className="bg-gray-50 px-4">
                  {categories.length === 0 && (
                    <p className="py-3 text-sm text-muted">No categories yet</p>
                  )}
                  {categories.map((name) => (
                    <Link
                      key={name}
                      href={`/category/${encodeURIComponent(name)}`}
                      className="block border-b border-line py-3 last:border-b-0"
                    >
                      {name}
                    </Link>
                  ))}
                </div>
              )}

              <Link href="/contact" className={phoneLink("/contact")}>
                Contact Us
              </Link>
              <Link href="/shop" className={phoneLink("/shop")}>
                Shop
              </Link>
            </nav>

            <div className="mt-6 flex items-center gap-4">
              <AccountLink />
            </div>
          </div>
        )}

        {/* ===== DESKTOP BAR ===== */}
        <div className="mx-auto hidden max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-4 md:grid">
          <div>
            <Logo />
          </div>

          <nav className="flex items-center gap-6">
            <Link href="/" className={linkClass("/")}>
              Home
            </Link>
            <Link href="/about" className={linkClass("/about")}>
              About Us
            </Link>

            {/* Categories: opens on click, closes when you click elsewhere */}
            <div ref={deskCatsRef} className="relative">
              <button
                type="button"
                aria-expanded={deskCatsOpen}
                onClick={() => setDeskCatsOpen((v) => !v)}
                className="text-brand hover:opacity-80"
              >
                Product Category {deskCatsOpen ? "⌃" : "⌄"}
              </button>
              {deskCatsOpen && (
                <div className="absolute left-0 top-full z-50 min-w-44 rounded-lg border border-line bg-white py-2 shadow-lg">
                  {categories.length === 0 && (
                    <p className="px-4 py-2 text-sm text-muted">
                      No categories yet
                    </p>
                  )}
                  {categories.map((name) => (
                    <Link
                      key={name}
                      href={`/category/${encodeURIComponent(name)}`}
                      className="block px-4 py-2 text-sm hover:bg-gray-50"
                    >
                      {name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link href="/contact" className={linkClass("/contact")}>
              Contact Us
            </Link>
            <Link href="/shop" className={linkClass("/shop")}>
              Shop
            </Link>

            {isHome && <AccountLink />}
          </nav>

          <div className="flex items-center justify-end gap-3">
            {isHome && <Emblem className="h-20 w-20" />}
            {!isHome && (
              <>
                <SearchBox />
                <AccountLink />
                {PAYMENTS_ENABLED && <CartLink />}
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}