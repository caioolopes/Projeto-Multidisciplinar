import { useState } from "react";
import Link from "next/link";
import AppShell from "../../components/AppShell";
import FinanceChart from "../../components/FinanceChart";
import { EmptyState, Icon, money, SummaryCard } from "../../components/finance";
import {
  financialTotals,
  monthlySeries,
  useFinanceData,
} from "../../components/useFinanceData";

export default function BalanceSheetPage() {
  const { receivable, payable, loading, error, reload } = useFinanceData();
  const [period, setPeriod] = useState(12);
  const totals = financialTotals(receivable, payable);
  const monthly = monthlySeries(receivable, payable).slice(-period);
  const hasData = monthly.some((item) => item.received || item.paid);
  return (
    <AppShell
      title="Balanço financeiro"
      subtitle="Uma leitura clara das entradas, saídas e compromissos do seu caixa."
      actions={
        <button
          className="button"
          onClick={() => void reload()}
          disabled={loading}
        >
          <Icon name="refresh" size={15} /> Atualizar dados
        </button>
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
            className="summary-grid three"
            aria-label="Resultado financeiro"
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
              label="Total recebido"
              value={money(totals.received)}
              icon="down"
              tone="positive"
              detail="Contas efetivamente recebidas"
              loading={loading}
            />
            <SummaryCard
              label="Total pago"
              value={money(totals.paid)}
              icon="up"
              tone="negative"
              detail="Contas efetivamente pagas"
              loading={loading}
            />
          </section>
          <div className="report-grid">
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Recebimentos e pagamentos</h2>
                  <p>Contas concluídas por mês de cadastro</p>
                </div>
                <select
                  className="filter-select"
                  aria-label="Período do gráfico"
                  value={period}
                  onChange={(event) => setPeriod(Number(event.target.value))}
                >
                  <option value={3}>Últimos 3 meses</option>
                  <option value={6}>Últimos 6 meses</option>
                  <option value={12}>Últimos 12 meses</option>
                </select>
              </div>
              {loading ? (
                <div className="skeleton" style={{ height: 220 }} />
              ) : hasData ? (
                <FinanceChart data={monthly} />
              ) : (
                <EmptyState
                  title="Sem dados no período"
                  description="Contas concluídas aparecerão neste gráfico."
                />
              )}
            </section>
            <section className="panel">
              <div className="panel-header">
                <div>
                  <h2>Valores em aberto</h2>
                  <p>Compromissos ainda pendentes</p>
                </div>
              </div>
              <div className="quick-links">
                <div className="quick-link">
                  <span className="quick-icon">
                    <Icon name="down" />
                  </span>
                  <span>
                    A receber<small>Contas pendentes</small>
                  </span>
                  <strong className="amount positive">
                    {loading ? "—" : money(totals.pendingIncome)}
                  </strong>
                </div>
                <div className="quick-link">
                  <span
                    className="quick-icon"
                    style={{
                      background: "var(--negative-soft)",
                      color: "var(--negative)",
                    }}
                  >
                    <Icon name="up" />
                  </span>
                  <span>
                    A pagar<small>Contas pendentes</small>
                  </span>
                  <strong className="amount negative">
                    {loading ? "—" : money(totals.pendingExpense)}
                  </strong>
                </div>
                <div className="quick-link">
                  <span className="quick-icon">
                    <Icon name="chart" />
                  </span>
                  <span>
                    Resultado projetado
                    <small>Saldo + pendências líquidas</small>
                  </span>
                  <strong className="amount">
                    {loading
                      ? "—"
                      : money(
                          totals.balance +
                            totals.pendingIncome -
                            totals.pendingExpense,
                        )}
                  </strong>
                </div>
              </div>
              <p
                className="muted"
                style={{ fontSize: 11, lineHeight: 1.5, marginTop: 20 }}
              >
                O resultado projetado considera todos os valores pendentes, sem
                prever quando serão liquidados.
              </p>
            </section>
            <section className="panel full">
              <div className="panel-header">
                <div>
                  <h2>Resumo mensal</h2>
                  <p>
                    Comparativo de contas concluídas, agrupadas pelo mês em que
                    foram cadastradas
                  </p>
                </div>
                <Link className="button" href="/dashboard">
                  Visão geral <Icon name="chevron" size={14} />
                </Link>
              </div>
              {loading ? (
                <div className="skeleton" style={{ height: 180 }} />
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Mês</th>
                        <th>Recebimentos</th>
                        <th>Pagamentos</th>
                        <th>Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthly.map((item) => (
                        <tr key={item.key}>
                          <td>
                            <strong style={{ textTransform: "capitalize" }}>
                              {item.month} {item.year}
                            </strong>
                          </td>
                          <td className="amount positive">
                            {money(item.received)}
                          </td>
                          <td className="amount negative">
                            {money(item.paid)}
                          </td>
                          <td
                            className={`amount ${item.received - item.paid > 0 ? "positive" : item.received - item.paid < 0 ? "negative" : ""}`}
                          >
                            {money(item.received - item.paid)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </AppShell>
  );
}
