import Link from "next/link";
import { useRouter } from "next/router";
import { ReactNode, useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { Icon } from "./finance";
import { supportUrl } from "../config/support";

const nav = [
  { href: "/dashboard", label: "Visão geral", icon: "grid" },
  { href: "/accounts-receivable", label: "Contas a receber", icon: "down" },
  { href: "/accounts-payable", label: "Contas a pagar", icon: "up" },
  { href: "/balance-sheet", label: "Balanço financeiro", icon: "chart" },
];

type User = { username: string; email: string };

export default function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const { data: user, error: userError } = useSWR<User>(
    "/api/v1/user",
    async (url) => {
      const response = await fetch(url);
      if (response.status === 401) {
        window.location.replace("/");
        throw new Error("Sessão expirada");
      }
      if (!response.ok) throw new Error("Não foi possível carregar o perfil.");
      return response.json();
    },
  );

  useEffect(() => {
    setTheme(
      window.localStorage.getItem("caixacerto-theme") === "dark"
        ? "dark"
        : "light",
    );
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("caixacerto-theme", theme);
  }, [theme]);
  useEffect(() => setMobileOpen(false), [router.pathname]);
  useEffect(() => setProfileOpen(false), [router.pathname]);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (!profileRef.current?.contains(event.target as Node))
        setProfileOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileOpen(false);
        if (profileRef.current?.contains(document.activeElement))
          profileButtonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/v1/sessions", { method: "DELETE" });
      if (!response.ok)
        throw new Error("Não foi possível encerrar sua sessão.");
      window.location.assign("/");
    } catch (failure) {
      setLogoutError(
        failure instanceof Error ? failure.message : "Não foi possível sair.",
      );
      setLoggingOut(false);
    }
  }

  return (
    <div className={`app-layout ${collapsed ? "sidebar-collapsed" : ""}`}>
      {mobileOpen && (
        <button
          className="mobile-scrim"
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside className={`app-sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-brand-row">
          <Link href="/dashboard" className="brand" title="CaixaCerto">
            <span className="brand-mark">C</span>
            <span className="brand-name">
              caixa<span>certo</span>
            </span>
          </Link>
          <button
            className="icon-button collapse-button"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expandir menu" : "Recolher menu"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            <Icon name="menu" />
          </button>
          <button
            className="icon-button mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Fechar menu"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="sidebar-section-label">MENU PRINCIPAL</div>
        <nav className="sidebar-nav" aria-label="Navegação principal">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-link ${router.pathname === item.href ? "active" : ""}`}
              aria-current={router.pathname === item.href ? "page" : undefined}
              title={item.label}
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
              {router.pathname === item.href && <i />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <span className="help-symbol">✦</span>
            <strong>Seu financeiro em dia</strong>
            <p>Organização e clareza para cada decisão.</p>
          </div>
          <div className="profile-row">
            <span className="avatar">
              {user?.username?.slice(0, 1).toUpperCase() || "C"}
            </span>
            <span className="profile-info">
              <strong>{user?.username || "Minha conta"}</strong>
              <small>
                {user?.email ||
                  (userError ? "Perfil indisponível" : "Carregando perfil...")}
              </small>
            </span>
            <button
              className="icon-button"
              title="Sair"
              aria-label="Sair"
              disabled={loggingOut}
              onClick={logout}
            >
              <Icon name="logout" size={18} />
            </button>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="app-topbar">
          <div className="topbar-leading">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
            >
              <Icon name="menu" />
            </button>
            <span className="topbar-section">Workspace</span>
            <Icon name="chevron" size={14} />
            <strong>{title}</strong>
          </div>
          <div className="topbar-actions">
            <span className="topbar-date">
              {new Intl.DateTimeFormat("pt-BR", {
                month: "long",
                year: "numeric",
              }).format(new Date())}
            </span>
            <button
              className="icon-button"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-label={`Ativar tema ${theme === "light" ? "escuro" : "claro"}`}
              title={`Ativar tema ${theme === "light" ? "escuro" : "claro"}`}
            >
              <Icon name={theme === "light" ? "moon" : "sun"} />
            </button>
            <div className="profile-dropdown" ref={profileRef}>
              <button
                ref={profileButtonRef}
                type="button"
                className="profile-trigger"
                aria-label="Abrir menu do perfil"
                aria-expanded={profileOpen}
                aria-controls="profile-menu"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <span className="avatar">
                  {user?.username?.slice(0, 1).toUpperCase() || "C"}
                </span>
                <span className="profile-trigger-name">
                  {user?.username || "Minha conta"}
                </span>
                <Icon name="caret" size={14} />
              </button>
              <div
                id="profile-menu"
                className={`profile-menu ${profileOpen ? "open" : ""}`}
                role="menu"
                aria-label="Perfil"
                inert={!profileOpen}
              >
                <div className="profile-menu-heading">
                  <span className="avatar large">
                    {user?.username?.slice(0, 1).toUpperCase() || "C"}
                  </span>
                  <div>
                    <strong>{user?.username || "Minha conta"}</strong>
                    <small>
                      {user?.email ||
                        (userError ? "E-mail indisponível" : "Carregando...")}
                    </small>
                  </div>
                </div>
                <div className="profile-menu-divider" />
                <Link
                  role="menuitem"
                  href="/profile"
                  className="profile-menu-item"
                  onClick={() => setProfileOpen(false)}
                >
                  <Icon name="user" size={17} /> Editar meus dados
                </Link>
                <Link
                  role="menuitem"
                  className="profile-menu-item"
                  href={supportUrl || "/support"}
                  target={supportUrl?.startsWith("http") ? "_blank" : undefined}
                  rel={
                    supportUrl?.startsWith("http")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  onClick={() => setProfileOpen(false)}
                >
                  <Icon name="help" size={17} /> Suporte
                </Link>
                <div className="profile-menu-divider" />
                <button
                  role="menuitem"
                  type="button"
                  className="profile-menu-item logout"
                  disabled={loggingOut}
                  onClick={() => {
                    setProfileOpen(false);
                    void logout();
                  }}
                >
                  <Icon name="logout" size={17} />
                  {loggingOut ? "Saindo..." : "Sair da conta"}
                </button>
              </div>
            </div>
          </div>
        </header>
        <main className="page-content">
          <div className="page-header">
            <div>
              <div className="eyebrow">
                VISÃO FINANCEIRA <span>/</span> {title.toUpperCase()}
              </div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className="page-actions">{actions}</div>}
          </div>
          {logoutError && (
            <div className="notice error" role="alert">
              {logoutError}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
