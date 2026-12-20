import { FormEvent, useEffect, useState } from "react";
import { Icon } from "../components/finance";

type AuthMode = "login" | "register";
type AccountType = "cliente" | "loja";
type ApiError = { message?: string; action?: string };

export default function HomePage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [accountType, setAccountType] = useState<AccountType>("cliente");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<ApiError | null>(null);
  useEffect(() => {
    setTheme(
      window.localStorage.getItem("platform-theme") === "dark"
        ? "dark"
        : "light",
    );
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("platform-theme", theme);
  }, [theme]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setFeedback(null);
    try {
      const response = await fetch(
        mode === "login"
          ? accountType === "cliente"
            ? "/api/v1/sessions"
            : "/api/v1/loja/sessions"
          : accountType === "cliente"
            ? "/api/v1/users"
            : "/api/v1/lojas",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email, password }
              : accountType === "cliente"
                ? { username, email, password }
                : { lojaname: username, email, password },
          ),
        },
      );
      const body = (await response.json()) as ApiError;
      if (!response.ok) throw body;
      if (mode === "login") {
        window.location.assign(
          accountType === "cliente" ? "/listalojas" : "/loja/cardapio",
        );
        return;
      }
      setPassword("");
      setMode("login");
      setFeedback({
        message: "Conta criada com sucesso.",
        action: "Entre com seu email e senha para acessar o financeiro.",
      });
    } catch (failure) {
      const error = failure as ApiError;
      setFeedback({
        message: error.message || "Não foi possível concluir a operação.",
        action: error.action || "Confira os dados e tente novamente.",
      });
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-intro">
        <div className="auth-top">
          <div className="brand">
            <span className="brand-mark">C</span>
          </div>
          <button
            className="icon-button"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label={`Ativar tema ${theme === "light" ? "escuro" : "claro"}`}
          >
            <Icon name={theme === "light" ? "moon" : "sun"} />
          </button>
        </div>
        <div className="auth-copy">
          <h1>
            <span>Seu negócio mais forte.</span>
          </h1>
          
        </div>
        <div className="auth-footer">Clareza para crescer.</div>
      </section>
      <section className="auth-form-side">
        <div className="auth-form-card">
          <div className="eyebrow">ACESSO À PLATAFORMA</div>
          <h2>
            {mode === "login"
              ? accountType === "cliente"
                ? "Acesso do cliente"
                : "Acesso da loja"
              : accountType === "cliente"
                ? "Crie sua conta"
                : "Cadastre sua loja"}
          </h2>
          <p>
            {mode === "login"
              ? accountType === "cliente"
                ? "Entre para ver as lojas disponíveis."
                : "Entre para gerenciar seu cardápio."
              : accountType === "cliente"
                ? "Comece a organizar suas finanças hoje."
                : "Cadastre sua loja e publique seu cardápio."}
          </p>
          <div className="auth-tabs" role="tablist" aria-label="Tipo de conta">
            <button
              role="tab"
              aria-selected={accountType === "cliente"}
              className={accountType === "cliente" ? "active" : ""}
              type="button"
              onClick={() => {
                setAccountType("cliente");
                setFeedback(null);
              }}
            >
              Cliente
            </button>
            <button
              role="tab"
              aria-selected={accountType === "loja"}
              className={accountType === "loja" ? "active" : ""}
              type="button"
              onClick={() => {
                setAccountType("loja");
                setFeedback(null);
              }}
            >
              Loja
            </button>
          </div>
          <div className="auth-tabs" role="tablist" aria-label="Tipo de acesso">
            <button
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "active" : ""}
              type="button"
              onClick={() => {
                setMode("login");
                setFeedback(null);
              }}
            >
              Entrar
            </button>
            <button
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "active" : ""}
              type="button"
              onClick={() => {
                setMode("register");
                setFeedback(null);
              }}
            >
              Criar conta
            </button>
          </div>
          <form onSubmit={submit} className="auth-fields">
            {mode === "register" && (
              <label className="field">
                {accountType === "cliente" ? "Nome de usuário" : "Nome da loja"}
                <input
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={
                    accountType === "cliente"
                      ? "Seu nome de usuário"
                      : "Nome comercial da loja"
                  }
                />
              </label>
            )}
            <label className="field">
              Email
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="voce@empresa.com.br"
              />
            </label>
            <label className="field">
              Senha
              <input
                required
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Digite sua senha"
              />
            </label>
            {feedback && (
              <div
                className={`notice ${feedback.message?.includes("sucesso") ? "" : "error"}`}
                role="status"
              >
                <strong>{feedback.message}</strong>
                {feedback.action && (
                  <span style={{ display: "block", marginTop: 4 }}>
                    {feedback.action}
                  </span>
                )}
              </div>
            )}
            <button className="button primary auth-submit" disabled={loading}>
              {loading
                ? "Aguarde..."
                : mode === "login"
                  ? accountType === "cliente"
                    ? "Entrar como cliente"
                    : "Entrar como loja"
                  : accountType === "cliente"
                    ? "Criar conta"
                    : "Cadastrar loja"}
            </button>
          </form>
          <p className="auth-security">
            <Icon name="wallet" size={14} /> Acesso seguro para você e seu
            negócio
          </p>
        </div>
      </section>
    </main>
  );
}
