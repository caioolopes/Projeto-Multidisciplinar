import { FormEvent, useEffect, useState } from "react";
import useSWR from "swr";
import AppShell from "../../components/AppShell";
import { Icon } from "../../components/finance";

type Profile = { username: string; email: string };
type ApiError = { message?: string; action?: string };
async function fetchProfile(url: string): Promise<Profile> {
  const response = await fetch(url);
  if (response.status === 401) {
    window.location.replace("/");
    throw new Error("Sessão expirada.");
  }
  if (!response.ok) throw new Error("Não foi possível carregar seus dados.");
  return response.json();
}

export default function ProfilePage() {
  const {
    data: user,
    error: loadError,
    mutate,
  } = useSWR<Profile>("/api/v1/user", fetchProfile);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setEmail(user.email);
    }
  }, [user]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || saving) return;
    const changes: Record<string, string> = {};
    if (username.trim() !== user.username) changes.username = username.trim();
    if (email.trim() !== user.email) changes.email = email.trim();
    if (password) changes.password = password;
    if (!Object.keys(changes).length) {
      setSuccess("Nenhuma alteração para salvar.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(
        `/api/v1/users/${encodeURIComponent(user.username)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(changes),
        },
      );
      const body = (await response.json()) as ApiError;
      if (!response.ok)
        throw new Error(
          body.message || "Não foi possível atualizar seus dados.",
        );
      setPassword("");
      await mutate();
      setSuccess("Dados atualizados com sucesso.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível atualizar seus dados.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      title="Meu perfil"
      subtitle="Visualize e atualize as informações da sua conta."
    >
      <div className="profile-page-grid">
        <section className="panel profile-card">
          <div className="avatar profile-avatar">
            {user?.username?.slice(0, 1).toUpperCase() || "C"}
          </div>
          <h2>{user?.username || "Minha conta"}</h2>
          <p>{user?.email || "Carregando dados..."}</p>
          <div className="profile-card-note">
            <Icon name="user" size={17} /> Seus dados são usados para
            identificar sua conta no CaixaCerto.
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Dados pessoais</h2>
              <p>Altere seu nome de usuário, e-mail ou senha.</p>
            </div>
          </div>
          {loadError && (
            <div className="notice error" role="alert">
              {loadError.message}{" "}
              <button className="button" onClick={() => void mutate()}>
                Tentar novamente
              </button>
            </div>
          )}
          {!user && !loadError ? (
            <div aria-label="Carregando perfil">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
            </div>
          ) : (
            user && (
              <form className="profile-form" onSubmit={save}>
                <label className="field">
                  Nome de usuário
                  <input
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                  <span className="field-hint">
                    Este nome é exibido no seu perfil.
                  </span>
                </label>
                <label className="field">
                  E-mail cadastrado
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <label className="field">
                  Nova senha <span className="field-hint">Opcional</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Deixe em branco para manter a senha atual"
                  />
                </label>
                {error && (
                  <div className="notice error" role="alert">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="notice" role="status">
                    {success}
                  </div>
                )}
                <div className="form-actions">
                  <button
                    className="button primary"
                    type="submit"
                    disabled={saving}
                  >
                    {saving ? "Salvando..." : "Salvar alterações"}
                  </button>
                </div>
              </form>
            )
          )}
        </section>
      </div>
    </AppShell>
  );
}
