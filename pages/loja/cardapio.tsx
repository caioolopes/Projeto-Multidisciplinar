import { FormEvent, useEffect, useState } from "react";
import { Icon } from "../../components/finance";

type Item = {
  id: string;
  name: string;
  description: string | null;
  price: number | string;
  stock: number;
  status: string;
};
type Store = { id: string; lojaname: string; email: string };

export default function LojaCardapioPage() {
  const [store, setStore] = useState<Store | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  async function loadStore() {
    const response = await fetch("/api/v1/loja");
    if (response.status === 401) {
      window.location.replace("/");
      return;
    }
    if (!response.ok) throw new Error("Não foi possível carregar a loja.");
    const current = (await response.json()) as Store;
    setStore(current);
    setProfileName(current.lojaname);
    setProfileEmail(current.email);
    const itemsResponse = await fetch(`/api/v1/cardapios?lojaId=${current.id}`);
    if (!itemsResponse.ok)
      throw new Error("Não foi possível carregar o cardápio.");
    setItems(await itemsResponse.json());
  }

  useEffect(() => {
    loadStore()
      .catch((failure) =>
        setError(
          failure instanceof Error
            ? failure.message
            : "Erro ao carregar dados.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  async function createItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!store) return;
    setError("");
    const response = await fetch(
      editingItemId
        ? `/api/v1/cardapios/${editingItemId}`
        : "/api/v1/cardapios",
      {
        method: editingItemId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          price: Number(price),
          stock: Number(stock),
          ...(editingItemId ? {} : { lojaId: store.id }),
        }),
      },
    );
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setError(body?.message || "Não foi possível cadastrar o item.");
      return;
    }
    const created = (await response.json()) as Item;
    setItems((current) =>
      editingItemId
        ? current.map((item) => (item.id === created.id ? created : item))
        : [...current, created],
    );
    setEditingItemId(null);
    setName("");
    setDescription("");
    setPrice("");
    setStock("0");
  }

  async function logout() {
    await fetch("/api/v1/loja/sessions", { method: "DELETE" });
    window.location.assign("/");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!store) return;
    setSavingProfile(true);
    const response = await fetch(
      `/api/v1/lojas/${encodeURIComponent(store.lojaname)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lojaname: profileName, email: profileEmail }),
      },
    );
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      setError(body?.message || "Não foi possível atualizar a loja.");
    } else {
      const updated = (await response.json()) as Store;
      setStore((current) => (current ? { ...current, ...updated } : updated));
      setEditingProfile(false);
    }
    setSavingProfile(false);
  }

  async function toggleAvailability(item: Item) {
    const status =
      item.status === "INDISPONIVEL" ? "DISPONIVEL" : "INDISPONIVEL";
    const response = await fetch(`/api/v1/cardapios/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (response.ok) {
      const updated = (await response.json()) as Item;
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? updated : entry)),
      );
    }
  }

  async function deleteItem(id: string) {
    if (!window.confirm("Excluir este item do cardápio?")) return;
    const response = await fetch(`/api/v1/cardapios/${id}`, {
      method: "DELETE",
    });
    if (response.ok)
      setItems((current) => current.filter((item) => item.id !== id));
  }

  function editItem(item: Item) {
    setEditingItemId(item.id);
    setName(item.name);
    setDescription(item.description || "");
    setPrice(String(item.price));
    setStock(String(item.stock));
  }

  function cancelItemEdit() {
    setEditingItemId(null);
    setName("");
    setDescription("");
    setPrice("");
    setStock("0");
  }

  return (
    <main className="store-admin-page">
      <header className="store-admin-header">
        <div>
          <span className="brand-mark">C</span>
          <div>
            <strong>{store?.lojaname || "Área da loja"}</strong>
            <small>{store?.email || "Gerencie seu cardápio"}</small>
          </div>
        </div>
        <div className="store-profile-wrap">
          <button
            className="profile-trigger"
            onClick={() => setProfileOpen((open) => !open)}
            aria-expanded={profileOpen}
          >
            <span className="avatar">
              {store?.lojaname?.slice(0, 1).toUpperCase() || "L"}
            </span>
            <span>{store?.lojaname || "Minha loja"}</span>
            <Icon name="caret" size={14} />
          </button>
          {profileOpen && (
            <div className="store-profile-menu">
              <button
                className="profile-menu-item"
                onClick={() => {
                  setEditingProfile(true);
                  setProfileOpen(false);
                }}
              >
                <Icon name="user" size={17} /> Alterar informações
              </button>
              <button className="profile-menu-item logout" onClick={logout}>
                <Icon name="logout" size={17} /> Sair da loja
              </button>
            </div>
          )}
        </div>
      </header>
      <div className="store-admin-content">
        <h1>Cadastro de cardápio</h1>
        <p>Adicione os produtos que sua loja oferece.</p>
        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}
        {editingProfile && store && (
          <form className="panel store-profile-form" onSubmit={saveProfile}>
            <div className="panel-header">
              <div>
                <h2>Informações da loja</h2>
                <p>Atualize os dados exibidos para os clientes.</p>
              </div>
              <button
                type="button"
                className="button"
                onClick={() => setEditingProfile(false)}
              >
                Cancelar
              </button>
            </div>
            <div className="profile-edit-fields">
              <label className="field">
                Nome da loja
                <input
                  required
                  value={profileName}
                  onChange={(event) => setProfileName(event.target.value)}
                />
              </label>
              <label className="field">
                Email
                <input
                  required
                  type="email"
                  value={profileEmail}
                  onChange={(event) => setProfileEmail(event.target.value)}
                />
              </label>
              <button className="button primary" disabled={savingProfile}>
                {savingProfile ? "Salvando..." : "Salvar alterações"}
              </button>
            </div>
          </form>
        )}
        <div className="store-admin-grid">
          <form className="panel auth-fields" onSubmit={createItem}>
            <h2>{editingItemId ? "Editar item" : "Novo item"}</h2>
            <label className="field">
              Nome
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="field">
              Descrição
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
            <label className="field">
              Preço
              <input
                required
                min="0"
                step="0.01"
                type="number"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </label>
            <label className="field">
              Estoque
              <input
                min="0"
                type="number"
                value={stock}
                onChange={(event) => setStock(event.target.value)}
              />
            </label>
            <div className="item-form-actions">
              <button className="button primary" disabled={loading}>
                {editingItemId ? "Salvar alterações" : "Cadastrar item"}
              </button>
              {editingItemId && (
                <button
                  type="button"
                  className="button"
                  onClick={cancelItemEdit}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
          <section className="panel">
            <h2>Itens cadastrados</h2>
            {items.length === 0 ? (
              <div className="empty-state">
                <Icon name="grid" size={26} />
                <p>Nenhum item cadastrado.</p>
              </div>
            ) : (
              <div className="recent-list">
                {items.map((item) => (
                  <div className="recent-item" key={item.id}>
                    <span className="quick-icon">
                      <Icon name="check" size={16} />
                    </span>
                    <span className="recent-name">
                      <strong>{item.name}</strong>
                      <small>
                        {item.description || `Estoque: ${item.stock}`}
                      </small>
                    </span>
                    <span className="store-item-actions">
                      <strong>R$ {Number(item.price).toFixed(2)}</strong>
                      <button className="button" onClick={() => editItem(item)}>
                        Editar
                      </button>
                      <button
                        className="button"
                        onClick={() => void toggleAvailability(item)}
                      >
                        {item.status === "INDISPONIVEL"
                          ? "Ativar"
                          : "Indisponível"}
                      </button>
                      <button
                        className="button danger"
                        onClick={() => void deleteItem(item.id)}
                      >
                        Excluir
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
