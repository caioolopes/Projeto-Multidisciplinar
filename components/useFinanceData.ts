import { useEffect, useState } from "react";
import type { Account } from "./finance";

export function useFinanceData() {
  const [receivable, setReceivable] = useState<Account[]>([]);
  const [payable, setPayable] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function reload() {
    setLoading(true);
    setError("");
    try {
      const [incoming, outgoing] = await Promise.all([
        fetch("/api/v1/accounts-receivable"),
        fetch("/api/v1/accounts-payable"),
      ]);
      if (incoming.status === 401 || outgoing.status === 401) {
        window.location.replace("/");
        return;
      }
      if (!incoming.ok || !outgoing.ok)
        throw new Error("Não foi possível carregar os dados financeiros.");
      const [incomeData, expenseData] = await Promise.all([
        incoming.json(),
        outgoing.json(),
      ]);
      setReceivable(incomeData);
      setPayable(expenseData);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Falha de conexão.",
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void reload();
  }, []);
  return { receivable, payable, loading, error, reload };
}

export function financialTotals(receivable: Account[], payable: Account[]) {
  const received = receivable
    .filter((item) => item.status === "PAID")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const paid = payable
    .filter((item) => item.status === "PAID")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const pendingIncome = receivable
    .filter((item) => item.status === "PENDING")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const pendingExpense = payable
    .filter((item) => item.status === "PENDING")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  return {
    received,
    paid,
    balance: received - paid,
    pendingIncome,
    pendingExpense,
  };
}

export function monthlySeries(receivable: Account[], payable: Account[]) {
  const now = new Date();
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
    const sum = (accounts: Account[]) =>
      accounts
        .filter((item) => {
          const created = new Date(item.createdAt);
          return (
            item.status === "PAID" &&
            created.getFullYear() === date.getFullYear() &&
            created.getMonth() === date.getMonth()
          );
        })
        .reduce((total, item) => total + Number(item.amount), 0);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      month: new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(date),
      year: date.getFullYear(),
      received: sum(receivable),
      paid: sum(payable),
    };
  });
}
