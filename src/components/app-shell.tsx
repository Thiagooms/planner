"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { authClient } from "@/modules/identity/auth-client";
import { Dialog } from "./dialog";
import { Icon, type IconName } from "./icon";
import { SignOutButton } from "./sign-out-button";
import { markFirstViewShown } from "./view-title";

export type Screen = { href: string; label: string; icon: IconName; onlyInMore?: boolean };
type AppShellProps = {
  userName: string;
  screens: Screen[];
  settings?: Screen;
  primaryAction?: { label: string; onClick: () => void };
  children: ReactNode;
};

const MODULES: Screen[] = [
  { href: "/professional", label: "Profissional", icon: "arch" },
  { href: "/academic", label: "Acadêmico", icon: "book" },
];
const SCREENS_BEFORE_ACTION = 2;

function renewSession() {
  void authClient.getSession().catch(() => null);
}

const isScreenActive = (pathname: string, href: string) =>
  MODULES.some((module) => module.href === href) ? pathname === href : pathname.startsWith(href);

export function AppShell({ userName, screens, settings, primaryAction, children }: AppShellProps) {
  const pathname = usePathname();
  const tabs = screens.filter(({ onlyInMore }) => !onlyInMore);
  const otherScreens = screens.filter(({ onlyInMore }) => onlyInMore);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  useEffect(markFirstViewShown, []);
  useEffect(renewSession, []);

  const moduleSwitch = (
    <nav className="module-switch" aria-label="Módulo">
      {MODULES.map(({ href, label, icon }) => (
        <Link className="module-link" key={href} href={href} aria-current={pathname.startsWith(href) || undefined}>
          <Icon name={icon} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
  const tab = ({ href, label, icon }: Screen) => (
    <li key={href}>
      <Link className="tab" href={href} aria-current={isScreenActive(pathname, href) ? "page" : undefined}>
        <Icon name={icon} />
        <span>{label}</span>
      </Link>
    </li>
  );

  const navLink = ({ href, label, icon }: Screen, onClick?: () => void) => (
    <Link
      className="nav-link"
      href={href}
      title={label}
      aria-current={isScreenActive(pathname, href) ? "page" : undefined}
      onClick={onClick}
    >
      <Icon name={icon} />
      <span className="rail-hide">{label}</span>
    </Link>
  );

  return (
    <div className="app">
      <header className="topbar">{moduleSwitch}</header>
      <aside className="sidebar" aria-label="Navegação">
        <NavToggle />
        {moduleSwitch}
        {primaryAction && (
          <button
            className="button button-primary"
            type="button"
            title={primaryAction.label}
            onClick={primaryAction.onClick}
          >
            <Icon name="plus" />
            <span className="rail-hide">{primaryAction.label}</span>
          </button>
        )}
        <nav id="sidebar-nav" aria-label="Telas do módulo">
          <ul className="nav-list">
            {screens.map((screen) => (
              <li key={screen.href}>{navLink(screen)}</li>
            ))}
          </ul>
        </nav>
        <div className="sidebar-foot grid gap-2">
          {settings && navLink(settings)}
          <p className="panel-note rail-hide">{userName}</p>
          <SignOutButton />
        </div>
      </aside>
      <main className="main">{children}</main>
      <nav className="tabbar" aria-label="Atalhos">
        <ul>
          {tabs.slice(0, SCREENS_BEFORE_ACTION).map(tab)}
          {primaryAction && (
            <li>
              <button
                className="tab-add"
                type="button"
                aria-label={primaryAction.label}
                onClick={primaryAction.onClick}
              >
                <Icon name="plus" />
              </button>
            </li>
          )}
          {tabs.slice(SCREENS_BEFORE_ACTION).map(tab)}
          <li>
            <button className="tab" type="button" onClick={() => setIsMoreOpen(true)}>
              <Icon name="more" />
              <span>Mais</span>
            </button>
          </li>
        </ul>
      </nav>
      {isMoreOpen && (
        <Dialog title="Mais" onClose={() => setIsMoreOpen(false)}>
          {(close) => (
            <div className="form">
              <ul className="nav-list">
                {[...otherScreens, ...(settings ? [settings] : [])].map((screen) => (
                  <li key={screen.href}>{navLink(screen, close)}</li>
                ))}
              </ul>
              <p>Conta de {userName}</p>
              <SignOutButton />
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}

function NavToggle() {
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const wide = matchMedia("(min-width: 70rem)");
    const follow = () => {
      document.documentElement.dataset.nav = wide.matches ? "open" : "rail";
      setIsOpen(wide.matches);
    };
    follow();
    wide.addEventListener("change", follow);
    return () => wide.removeEventListener("change", follow);
  }, []);

  function toggle() {
    document.documentElement.dataset.nav = isOpen ? "rail" : "open";
    setIsOpen(!isOpen);
  }

  return (
    <button
      className="icon-button sidebar-toggle"
      type="button"
      aria-expanded={isOpen}
      aria-controls="sidebar-nav"
      aria-label={isOpen ? "Recolher navegação" : "Expandir navegação"}
      onClick={toggle}
    >
      <Icon name="collapse" />
    </button>
  );
}
