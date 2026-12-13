"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FREE_DELIVERY_THRESHOLD, company, formatMoney } from "@boldstone/shared";
import { useCart } from "@/lib/cart";
import { cn, telHref } from "@/lib/format";
import { ACCOUNT_LINKS, AccountMenu, useAccountName } from "./account-menu";
import { SignOutButton } from "./google-sign-in";
import { IconBag, IconClose, IconMenu, IconUser } from "./icons";
import { Wordmark } from "./wordmark";

/** Three doors: buy coffee, buy for a business, read the story. Everything else is one tap deeper or in the footer. */
export const NAV = [
  { href: "/shop", label: "Shop Coffee", also: ["/subscriptions"] },
  {
    href: "/business",
    label: "For Business",
    also: ["/wholesale", "/green-coffee"],
  },
  { href: "/about", label: "Our Story", also: ["/origins"] },
];

const MORE = [
  { href: "/trace", label: "Trace a bag" },
  { href: "/subscriptions", label: "How subscriptions work" },
  { href: "/contact", label: "Contact" },
];

/** accounts: sign-in exists (off on previews without the API). Who is signed in is read in the browser. */
export function SiteHeader({ accounts = false }: { accounts?: boolean }) {
  const pathname = usePathname();
  const { count, open } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // First name from a harmless flag cookie set at sign-in; the real session cookie is hidden from scripts.
  const name = useAccountName();

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const under = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const isActive = (item: (typeof NAV)[number]) =>
    under(item.href) || item.also.some(under);

  return (
    <>
      <div className="bg-forest text-paper/85">
        <div className="container-x flex h-9 items-center justify-between gap-4 font-mono text-[0.6875rem] uppercase tracking-[0.12em]">
          <p className="truncate">
            <span className="sm:hidden">Roasted in Melbourne · Delivered across Australia</span>
            <span className="hidden sm:inline">
              Grown in Uganda, Roasted Locally in Melbourne, Delivered Across Australia
            </span>
          </p>
          <p className="hidden shrink-0 lg:block">
            Free delivery over {formatMoney(FREE_DELIVERY_THRESHOLD, { compact: true })}
          </p>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-40 border-b bg-paper/92 backdrop-blur-md transition-[border-color,box-shadow] duration-300 supports-[backdrop-filter]:bg-paper/80",
          scrolled
            ? "border-line shadow-[0_1px_0_rgba(20,26,23,0.03)]"
            : "border-transparent",
        )}
      >
        <div className="container-x flex h-16 items-center justify-between gap-6 lg:h-[4.5rem]">
          <Link href="/" className="shrink-0" aria-label="Boldstone — home">
            <Wordmark className="text-[1.6rem] lg:text-[1.75rem]" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "relative rounded-[3px] px-4 py-2 text-[0.9375rem] transition-colors",
                      isActive(item) ? "text-ink" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {item.label}
                    {isActive(item) && (
                      <span className="absolute inset-x-4 -bottom-px h-px bg-ink" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1 sm:gap-2">
            {accounts && (
              <>
                <div className="hidden sm:block">
                  <AccountMenu name={name} />
                </div>
                <Link
                  href={name === null ? "/account/sign-in" : "/account"}
                  className="inline-flex size-11 items-center justify-center rounded-[3px] text-ink hover:bg-ink/5 sm:hidden"
                  aria-label={name === null ? "Sign in" : `Your account${name ? `, ${name}` : ""}`}
                >
                  <IconUser size={21} />
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={open}
              className="relative inline-flex h-11 items-center gap-2 rounded-[3px] px-3 text-[0.9375rem] text-ink hover:bg-ink/5"
              aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}
            >
              <IconBag size={21} />
              <span className="hidden sm:inline">Bag</span>
              <span
                className={cn(
                  "tabular grid min-w-5 place-items-center rounded-full px-1 font-mono text-[0.6875rem] leading-5 transition-colors",
                  count > 0 ? "bg-cherry text-paper" : "bg-ink/8 text-ink-3",
                )}
              >
                {count}
              </span>
            </button>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-[3px] hover:bg-ink/5 lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <IconMenu size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div
        className={cn(
          "fixed inset-0 z-50 bg-paper transition-[opacity,visibility] duration-300 lg:hidden",
          menuOpen ? "visible opacity-100" : "invisible opacity-0",
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className="container-x flex h-16 items-center justify-between border-b border-line">
          <Wordmark className="text-[1.6rem]" />
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-[3px] hover:bg-ink/5"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <IconClose size={22} />
          </button>
        </div>
        <nav
          aria-label="Mobile"
          className="container-x flex h-[calc(100dvh-4rem)] flex-col justify-between overflow-y-auto pb-8 pt-6"
        >
          <div>
            <ul className="divide-y divide-line border-b border-line">
              {NAV.map((item, i) => (
                <li
                  key={item.href}
                  className={cn(
                    "transition-[opacity,transform] duration-500",
                    menuOpen
                      ? "translate-y-0 opacity-100"
                      : "translate-y-2 opacity-0",
                  )}
                  style={{
                    transitionDelay: menuOpen ? `${80 + i * 40}ms` : "0ms",
                  }}
                >
                  <Link
                    href={item.href}
                    className="flex items-baseline justify-between py-4"
                  >
                    <span className="font-display text-[2rem] leading-none">
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-ink-3">
                      0{i + 1}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {accounts && (
              <div className="mt-6 rounded-[4px] border border-line p-4">
                {name === null ? (
                  <Link href="/account/sign-in" className="flex items-center gap-2.5 text-[1.0625rem] font-medium text-ink">
                    <IconUser size={20} />
                    Sign in
                  </Link>
                ) : (
                  <>
                    <p className="flex items-center gap-2.5 text-[1.0625rem] font-medium text-ink">
                      <IconUser size={20} />
                      {name ? `Hi, ${name}` : "Your account"}
                    </p>
                    <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                      {ACCOUNT_LINKS.map((l) => (
                        <li key={l.href}>
                          <Link href={l.href} className="text-[0.9375rem] text-ink-2 hover:text-ink">
                            {l.label === "Overview" ? "Your account" : l.label}
                          </Link>
                        </li>
                      ))}
                      <li>
                        <SignOutButton className="text-[0.9375rem] text-ink-3 hover:text-ink" />
                      </li>
                    </ul>
                  </>
                )}
              </div>
            )}
            <ul className="mt-6 space-y-3">
              {MORE.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[1.0625rem] text-ink-2 hover:text-ink"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-10 space-y-2 text-sm text-ink-2">
            <p className="eyebrow text-ink-3">Talk to us</p>
            {company.phones.map((p) => (
              <p key={p.number}>
                <a href={telHref(p.number)} className="hover:text-ink">
                  {p.label} {p.number}
                </a>
              </p>
            ))}
            <p>{company.email}</p>
            <Link
              href="/contact"
              className="inline-block font-medium text-leaf underline"
            >
              Send us a message
            </Link>
          </div>
        </nav>
      </div>
    </>
  );
}
