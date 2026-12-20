import { money } from "./finance";
import type { monthlySeries } from "./useFinanceData";

export default function FinanceChart({
  data,
}: {
  data: ReturnType<typeof monthlySeries>;
}) {
  const max = Math.max(
    1,
    ...data.flatMap((item) => [item.received, item.paid]),
  );
  return (
    <>
      <div className="legend">
        <span>
          <i /> Recebimentos
        </span>
        <span>
          <i className="out" /> Pagamentos
        </span>
      </div>
      <div
        className="chart"
        role="img"
        aria-label="Gráfico de recebimentos e pagamentos por mês de cadastro nos últimos 12 meses"
      >
        {data.map((item) => (
          <div className="chart-column" key={item.key}>
            <div className="chart-bars">
              <div
                className="chart-bar"
                style={{
                  height: `${Math.max(1, (item.received / max) * 100)}%`,
                }}
                title={`${item.month}: recebido ${money(item.received)}`}
              />
              <div
                className="chart-bar out"
                style={{ height: `${Math.max(1, (item.paid / max) * 100)}%` }}
                title={`${item.month}: pago ${money(item.paid)}`}
              />
            </div>
            <small>{item.month}</small>
          </div>
        ))}
      </div>
    </>
  );
}
