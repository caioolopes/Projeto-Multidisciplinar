import useSWR from "swr";
import Link from "next/link";
import { Icon } from "../../components/finance";

type Status = {
  updated_at: string;
  dependencies: {
    database: {
      version: string;
      opened_connections: number;
      max_connections: number;
    };
  };
};
async function fetchStatus(url: string): Promise<Status> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Não foi possível consultar o status.");
  return response.json();
}
export default function StatusPage() {
  const { data, error, isLoading, mutate } = useSWR<Status>(
    "/api/v1/status",
    fetchStatus,
    { refreshInterval: 10000 },
  );
  return (
    <main className="status-page">
      <div className="status-wrap">
        <div className="brand">
          <span className="brand-mark">C</span>
          <span className="brand-name">
            caixa<span>certo</span>
          </span>
        </div>
        <Link href="/dashboard" className="button">
          Voltar à visão geral
        </Link>
        <section className="panel">
          <div className="eyebrow">SAÚDE DO SISTEMA</div>
          <h1>Status da plataforma</h1>
          <p className="muted">
            Informações técnicas atualizadas automaticamente.
          </p>
          {error ? (
            <div className="notice error" role="alert">
              {error.message}{" "}
              <button className="button" onClick={() => void mutate()}>
                Tentar novamente
              </button>
            </div>
          ) : isLoading ? (
            <div aria-label="Carregando status">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
            </div>
          ) : (
            data && (
              <>
                <div className="status-state">
                  <Icon name="check" />
                  <strong>Serviços disponíveis</strong>
                </div>
                <div className="status-metrics">
                  <div>
                    <span>Última atualização</span>
                    <strong>
                      {new Date(data.updated_at).toLocaleString("pt-BR")}
                    </strong>
                  </div>
                  <div>
                    <span>Banco de dados</span>
                    <strong>Versão {data.dependencies.database.version}</strong>
                  </div>
                  <div>
                    <span>Conexões abertas</span>
                    <strong>
                      {data.dependencies.database.opened_connections}
                    </strong>
                  </div>
                  <div>
                    <span>Capacidade de conexões</span>
                    <strong>
                      {data.dependencies.database.max_connections}
                    </strong>
                  </div>
                </div>
              </>
            )
          )}
        </section>
      </div>
    </main>
  );
}
