import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AppShell from "../../components/AppShell";
import { Icon } from "../../components/finance";

type Item = {
  id: string;
  name: string;
  description?: string | null;
  price: string | number;
  stock: number;
  status: string;
};

export default function CardapioPage() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!router.isReady) return;
    fetch(
      `/api/v1/cardapios?lojaId=${encodeURIComponent(String(router.query.lojaId))}`,
    )
      .then(async (response) => {
        if (!response.ok)
          throw new Error("Não foi possível carregar o cardápio.");
        return (await response.json()) as Item[];
      })
      .then(setItems)
      .catch((failure) =>
        setError(
          failure instanceof Error
            ? failure.message
            : "Erro ao carregar cardápio.",
        ),
      );
  }, [router.isReady, router.query.lojaId]);
  return (
    <AppShell
      title="Cardápio"
      subtitle="Itens cadastrados para esta loja."
      actions={
        <Link href="/listalojas" className="button">
          Voltar às lojas
        </Link>
      }
    >
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      {!error && items.length === 0 ? (
        <div className="panel empty-state">
          <Icon name="grid" size={28} />
          <h2>Cardápio vazio</h2>
          <p>Esta loja ainda não possui itens cadastrados.</p>
        </div>
      ) : (
        <section className="store-grid">
          {items.map((item) => (
            <article
              className={`store-card ${item.status === "INDISPONIVEL" ? "store-card-unavailable" : ""}`}
              key={item.id}
            >
              <span className="store-card-icon">
                <Icon name="check" size={20} />
              </span>
              <span>
                <strong>{item.name}</strong>
                <small>
                  {item.description || `Estoque: ${item.stock}`}
                  {item.status === "INDISPONIVEL" && " · Indisponível"}
                </small>
              </span>
              <span className="store-card-price">
                <strong>R$ {Number(item.price).toFixed(2)}</strong>
                {item.status === "INDISPONIVEL" && <em>Indisponível</em>}
              </span>
            </article>
          ))}
        </section>
      )}
    </AppShell>
  );
}
