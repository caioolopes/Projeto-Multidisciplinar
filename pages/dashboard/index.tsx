import Link from "next/link";
import AppShell from "../../components/AppShell";
import FinanceChart from "../../components/FinanceChart";
import {
  dateLabel,
  EmptyState,
  Icon,
  money,
  SummaryCard,
} from "../../components/finance";
import {
  financialTotals,
  monthlySeries,
  useFinanceData,
} from "../../components/useFinanceData";

export default function DashboardPage() {
  const { receivable, payable, loading, error, reload } = useFinanceData();
  const totals = financialTotals(receivable, payable);
  const series = monthlySeries(receivable, payable);
  const recent = [
    ...receivable.map((item) => ({ ...item, kind: "in" })),
    ...payable.map((item) => ({ ...item, kind: "out" })),
  ]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);
  return (
    <AppShell
      title="Visão geral"
      subtitle="Acompanhe os números que importam para o seu negócio."
      actions={
        <>
          <button
            className="button"
            onClick={() => void reload()}
            disabled={loading}
          >
            <Icon name="refresh" size={15} /> Atualizar
          </button>
          <Link href="/accounts-receivable" className="button primary">
            <Icon name="plus" size={16} /> Novo lançamento
          </Link>
        </>
      }
    >
      {error && (
        <div className="notice error" role="alert">
          {error}{" "}
          <button className="button" onClick={() => void reload()}>
            Tentar novamente
          </button>
        </div>
      )}
      {!error && (
        <>
          <section
            className="summary-grid"
            aria-label="Indicadores financeiros"
          >
            <SummaryCard
              label="Saldo realizado"
              value={money(totals.balance)}
              icon="wallet"
              tone={
                totals.balance > 0
                  ? "positive"
                  : totals.balance < 0
                    ? "negative"
                    : "default"
              }
              detail="Recebido menos pago · acumulado"
              loading={loading}
            />
            <SummaryCard
              label="Receitas recebidas"
              value={money(totals.received)}
              icon="down"
              tone="positive"
              detail="Contas com situação recebida"
              loading={loading}
            />
            <SummaryCard
              label="Despesas pagas"
              value={money(totals.paid)}
              icon="up"
              tone="negative"
              detail="Contas com situação paga"
              loading={loading}
            />
            <SummaryCard
              label="Resultado projetado"
              value={money(
                totals.balance + totals.pendingIncome - totals.pendingExpense,
              )}
              icon="chart"
              detail="Saldo + pendentes a receber − a pagar"
              loading={loading}
            />
          </section>
          <div className="dashboard-grid">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Fluxo financeiro</h2>
                  <p>
                    Contas concluídas por mês de cadastro · últimos 12 meses
                  </p>
                </div>
                <Link href="/balance-sheet" className="button">
                  Ver balanço <Icon name="chevron" size={14} />
                </Link>
              </div>
              {loading ? (
                <div className="skeleton" style={{ height: 220 }} />
              ) : (
                <FinanceChart data={series} />
              )}
            </section>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Movimentações recentes</h2>
                  <p>Últimos lançamentos cadastrados</p>
                </div>
              </div>
              {loading ? (
                <div className="skeleton" style={{ height: 220 }} />
              ) : recent.length ? (
                <div className="recent-list">
                  {recent.map((item) => (
                    <div
                      className={`recent-item ${item.kind}`}
                      key={`${item.kind}-${item.id}`}
                    >
                      <span className="quick-icon">
                        <Icon
                          name={item.kind === "in" ? "down" : "up"}
                          size={16}
                        />
                      </span>
                      <span className="recent-name">
                        <strong>{item.name}</strong>
                        <small>
                          {dateLabel(item.createdAt)} ·{" "}
                          {item.status === "PAID"
                            ? "Concluída"
                            : item.status === "PENDING"
                              ? "Pendente"
                              : "Cancelada"}
                        </small>
                      </span>
                      <strong
                        className={`amount ${item.kind === "in" ? "positive" : "negative"}`}
                      >
                        {item.kind === "in" ? "+" : "−"}
                        {money(item.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Sem movimentações"
                  description="Os lançamentos recentes aparecerão aqui."
                />
              )}
            </section>
          </div>
          <section className="panel" style={{ marginTop: 20 }}>
            <div className="panel-header">
              <div>
                <h2>Acesso rápido</h2>
                <p>Continue de onde parou</p>
              </div>
            </div>
            <div className="dashboard-grid">
              <div className="quick-links">
                <Link href="/accounts-receivable" className="quick-link">
                  <span className="quick-icon">
                    <Icon name="down" />
                  </span>
                  <span>
                    Contas a receber
                    <small>Gerencie entradas e recebimentos</small>
                  </span>
                  <Icon name="chevron" size={15} />
                </Link>
                <Link href="/accounts-payable" className="quick-link">
                  <span className="quick-icon">
                    <Icon name="up" />
                  </span>
                  <span>
                    Contas a pagar
                    <small>Acompanhe despesas e vencimentos</small>
                  </span>
                  <Icon name="chevron" size={15} />
                </Link>
              </div>
              <div className="quick-links">
                <Link href="/balance-sheet" className="quick-link">
                  <span className="quick-icon">
                    <Icon name="chart" />
                  </span>
                  <span>
                    Balanço financeiro
                    <small>Analise seu resultado e histórico</small>
                  </span>
                  <Icon name="chevron" size={15} />
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
