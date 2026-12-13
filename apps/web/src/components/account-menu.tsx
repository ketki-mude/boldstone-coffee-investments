"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  announceAccountChange,
  onAccountChange,
  readAccountName,
  writeAccountName,
} from "@/lib/account-flag";
import { cn } from "@/lib/format";
import { SignOutButton } from "./google-sign-in";
import { IconChevronDown, IconUser } from "./icons";

/** The account pages, in the order the header menu and the account side menu show them. */
export const ACCOUNT_LINKS = [
  { href: "/account", label: "Overview", exact: true },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/subscriptions", label: "Subscriptions" },
  { href: "/account/details", label: "My details" },
];

/** null: signed out. "": signed in without a name. Otherwise the first name. */
export function useAccountName(): string | null {
  const pathname = usePathname();
  const [name, setName] = useState<string | null>(null);
  useEffect(() => setName(readAccountName()), [pathname]);
  useEffect(() => onAccountChange(() => setName(readAccountName())), []);
  return name;
}

/** Header, laptop and up: "Sign in", or the customer's first name with a small menu (like Amazon's "Hello, Ketki"). */
export function AccountMenu({ name }: { name: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node))
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (name === null) {
    return (
      <Link
        href="/account/sign-in"
        className="inline-flex h-11 items-center gap-2 rounded-[3px] px-3 text-[0.9375rem] text-ink hover:bg-ink/5"
      >
        <IconUser size={20} />
        Sign in
      </Link>
    );
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="account-menu"
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-[3px] px-3 text-[0.9375rem] text-ink hover:bg-ink/5",
          open && "bg-ink/5",
        )}
      >
        <IconUser size={20} />
        <span className="max-w-[9rem] truncate">{name || "Account"}</span>
        <IconChevronDown
          size={16}
          className={cn(
            "text-ink-3 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div
          id="account-menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-[4px] border border-line bg-paper p-2 shadow-[0_12px_32px_-12px_rgba(20,26,23,0.25)]"
        >
          <p className="px-3 pb-2 pt-1.5 text-sm text-ink-3">
            {name ? `Hi, ${name}` : "Your account"}
          </p>
          <ul>
            {ACCOUNT_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="block rounded-[3px] px-3 py-2 text-[0.9375rem] text-ink hover:bg-ink/5"
                >
                  {l.label === "Overview" ? "Your account" : l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-1 border-t border-line pt-1">
            <SignOutButton className="block w-full rounded-[3px] px-3 py-2 text-left text-[0.9375rem] text-ink-2 hover:bg-ink/5 hover:text-ink" />
          </div>
        </div>
      )}
    </div>
  );
}

/** Put on signed-in pages: keeps the header's name up to date (older sign-ins, or a changed name). */
export function SyncAccountName({ fullName }: { fullName: string }) {
  useEffect(() => {
    const first = (fullName.trim().split(/\s+/)[0] ?? "").slice(0, 24);
    if (readAccountName() !== first) {
      writeAccountName(first);
      announceAccountChange();
    }
  }, [fullName]);
  return null;
}
