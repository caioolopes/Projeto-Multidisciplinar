import Link from "next/link";
import { useEffect, useState } from "react";
import AppShell from "../../components/AppShell";
import { Icon } from "../../components/finance";

type Loja = {
  id: string;
  lojaname: string;
  email: string;
  created_at: string;
};

export default function ListaLojasPage() {
  const [lojas, setLojas] = useState<Loja[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/v1/listalojas")
      .then(async (response) => {
        if (response.status === 401) {
          window.location.replace("/");
          return [];
        }
        if (!response.ok)
          throw new Error("Não foi possível carregar as lojas.");
        return (await response.json()) as Loja[];
      })
      .then(setLojas)
      .catch((failure) => {
        setError(
          failure instanceof Error
            ? failure.message
            : "Erro ao carregar lojas.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell
      title="Lojas cadastradas"
      subtitle="Selecione uma loja para consultar o cardápio."
      actions={<span className="button">Área do cliente</span>}
    >
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <div className="panel">
          <div className="skeleton" style={{ height: 160 }} />
        </div>
      ) : lojas.length === 0 ? (
        <div className="panel empty-state">
          <Icon name="grid" size={28} />
          <h2>Nenhuma loja cadastrada</h2>
          <p>As lojas disponíveis aparecerão aqui.</p>
        </div>
      ) : (
        <section className="store-grid" aria-label="Lojas cadastradas">
          {lojas.map((loja) => (
            <Link
              className="store-card"
              href={`/cardapios/${loja.id}`}
              key={loja.id}
            >
              <span className="store-card-icon">
                <Icon name="grid" size={22} />
              </span>
              <span>
                <strong>{loja.lojaname}</strong>
                <small>{loja.email}</small>
              </span>
              <Icon name="chevron" size={16} />
            </Link>
          ))}
        </section>
      )}
    </AppShell>
  );
}
