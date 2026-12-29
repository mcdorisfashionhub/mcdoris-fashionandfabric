import Link from "next/link";
import { STORE_NAME } from "../lib/settings";
import Logo from "./Logo";
const links = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/faq", label: "FAQ" },
  { href: "/returns", label: "Returns" },
   { href: "/visit", label: "Visit Us" },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-6 py-10 md:flex-row md:justify-between">
        <div className="flex justify-center">
  <Logo />
</div>

        <nav className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-brand">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <p className="px-6 pb-8 text-center text-xs">
        Copyright © {new Date().getFullYear()} {STORE_NAME}. All rights
        reserved.
      </p>
    </footer>
  );
}