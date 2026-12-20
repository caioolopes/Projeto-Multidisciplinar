import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AppShell from "./AppShell";
import {
  Account,
  BillStatus,
  dateLabel,
  EmptyState,
  Icon,
  money,
  SummaryCard,
} from "./finance";

type Kind = "payable" | "receivable";
type ApiError = { message?: string; errors?: string };
const PAGE_SIZE = 8;

export default function AccountsPage({ kind }: { kind: Kind }) {
  const incoming = kind === "receivable";
  const label = incoming ? "Contas a receber" : "Contas a pagar";
  const noun = incoming ? "receita" : "despesa";
  const endpoint = `/api/v1/accounts-${kind}`;
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<BillStatus>("PENDING");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sort, setSort] = useState("due-asc");
  const [page, setPage] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);

  const loadAccounts = useCallback(
    async (preserveNotice = false) => {
      setLoading(true);
      if (!preserveNotice) {
        setError("");
        setSuccess("");
      }
      try {
        const response = await fetch(endpoint);
        if (response.status === 401) {
          window.location.replace("/");
          return;
        }
        const body = await response.json();
        if (!response.ok)
          throw new Error(
            body.message || "Não foi possível carregar suas contas.",
          );
        setAccounts(body);
      } catch (failure) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Falha de conexão. Tente novamente.",
        );
      } finally {
        setLoading(false);
      }
    },
    [endpoint],
  );
  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setAmount("");
    setDueDate("");
    setStatus("PENDING");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch(
        editingId && incoming
          ? `${endpoint}/${encodeURIComponent(editingId)}`
          : editingId
            ? `${endpoint}?id=${encodeURIComponent(editingId)}`
            : endpoint,
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            amount: Number(amount),
            dueDate: dueDate || null,
            status,
          }),
        },
      );
      const body = (await response.json()) as ApiError;
      if (!response.ok)
        throw new Error(
          body.errors || body.message || "Não foi possível salvar a conta.",
        );
      resetForm();
      await loadAccounts(true);
      setSuccess(
        `${incoming ? "Receita" : "Despesa"} ${editingId ? "atualizada" : "cadastrada"} com sucesso.`,
      );
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível salvar a conta.",
      );
    } finally {
      setSaving(false);
    }
  }
  function edit(account: Account) {
    setEditingId(account.id);
    setName(account.name);
    setAmount(String(account.amount));
    setDueDate(account.dueDate?.slice(0, 10) || "");
    setStatus(account.status);
    setError("");
    setSuccess("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    formRef.current?.querySelector("input")?.focus();
  }
  async function changeStatus(account: Account, next: BillStatus) {
    if (updatingId) return;
    setUpdatingId(account.id);
    setError("");
    setSuccess("");
    try {
      const url = incoming
        ? `${endpoint}/${encodeURIComponent(account.id)}`
        : `${endpoint}?id=${encodeURIComponent(account.id)}`;
      const response = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const body = (await response.json()) as ApiError;
      if (!response.ok)
        throw new Error(
          body.message || "Não foi possível atualizar a situação.",
        );
      setAccounts((current) =>
        current.map((item) =>
          item.id === account.id ? { ...item, status: next } : item,
        ),
      );
      setSuccess("Situação atualizada com sucesso.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível atualizar a situação.",
      );
    } finally {
      setUpdatingId(null);
    }
  }
  async function remove(account: Account) {
    if (deletingId) return;
    setDeletingId(account.id);
    setDeleteError("");
    try {
      const response = await fetch(
        `${endpoint}?id=${encodeURIComponent(account.id)}`,
        { method: "DELETE" },
      );
      const body = (await response.json()) as ApiError;
      if (!response.ok)
        throw new Error(body.message || "Não foi possível excluir a conta.");
      if (editingId === account.id) resetForm();
      setDeleteId(null);
      await loadAccounts(true);
      setSuccess(`${incoming ? "Receita" : "Despesa"} excluída com sucesso.`);
    } catch (failure) {
      setDeleteError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível excluir a conta.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const pending = accounts.filter((item) => item.status === "PENDING");
  const paid = accounts.filter((item) => item.status === "PAID");
  const pendingTotal = pending.reduce(
    (total, item) => total + Number(item.amount),
    0,
  );
  const paidTotal = paid.reduce(
    (total, item) => total + Number(item.amount),
    0,
  );
  const nextDue = pending
    .filter((item) => item.dueDate)
    .sort(
      (a, b) => Date.parse(a.dueDate!) - Date.parse(b.dueDate!),
    )[0]?.dueDate;
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("pt-BR");
    return accounts
      .filter((item) => {
        const date = item.dueDate?.slice(0, 10) || "";
        return (
          item.name.toLocaleLowerCase("pt-BR").includes(query) &&
          (statusFilter === "ALL" || item.status === statusFilter) &&
          (!dateFrom || (date && date >= dateFrom)) &&
          (!dateTo || (date && date <= dateTo))
        );
      })
      .sort((a, b) => {
        if (sort === "amount-desc") return Number(b.amount) - Number(a.amount);
        if (sort === "amount-asc") return Number(a.amount) - Number(b.amount);
        if (sort === "newest")
          return Date.parse(b.createdAt) - Date.parse(a.createdAt);
        const first = a.dueDate
          ? Date.parse(a.dueDate)
          : Number.MAX_SAFE_INTEGER;
        const second = b.dueDate
          ? Date.parse(b.dueDate)
          : Number.MAX_SAFE_INTEGER;
        return sort === "due-desc" ? second - first : first - second;
      });
  }, [accounts, search, statusFilter, dateFrom, dateTo, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const selected = accounts.find((item) => item.id === deleteId);
  const statusOptions = (
    <>
      <option value="PENDING">Pendente</option>
      <option value="PAID">{incoming ? "Recebido" : "Pago"}</option>
      <option value="CANCELLED">Cancelado</option>
    </>
  );
  const statusControl = (account: Account) => (
    <select
      className={`status-select status-${account.status.toLowerCase()}`}
      aria-label={`Alterar situação de ${account.name}`}
      value={account.status}
      disabled={updatingId === account.id}
      onChange={(event) =>
        void changeStatus(account, event.target.value as BillStatus)
      }
    >
      {statusOptions}
    </select>
  );
  const actions = (account: Account) => (
    <div className="row-actions">
      <button className="button" type="button" onClick={() => edit(account)}>
        Editar
      </button>
      <button
        className="button"
        type="button"
        onClick={() => {
          setDeleteError("");
          setDeleteId(account.id);
        }}
      >
        Excluir
      </button>
    </div>
  );

  return (
    <AppShell
      title={label}
      subtitle={
        incoming
          ? "Acompanhe suas entradas e mantenha os recebimentos sob controle."
          : "Organize compromissos e acompanhe seus pagamentos."
      }
      actions={
        <button
          className="button primary"
          onClick={() => {
            resetForm();
            formRef.current?.scrollIntoView({ behavior: "smooth" });
            formRef.current?.querySelector("input")?.focus();
          }}
        >
          <Icon name="plus" size={16} /> Nova {noun}
        </button>
      }
    >
      <section
        className="summary-grid three"
        aria-label={`Resumo de ${label.toLowerCase()}`}
      >
        <SummaryCard
          label="Total pendente"
          value={error ? "—" : money(pendingTotal)}
          icon="clock"
          tone={incoming ? "positive" : "negative"}
          detail={
            error
              ? "Dados indisponíveis"
              : `${pending.length} ${pending.length === 1 ? "conta" : "contas"} em aberto`
          }
          loading={loading}
        />
        <SummaryCard
          label={incoming ? "Total recebido" : "Total pago"}
          value={error ? "—" : money(paidTotal)}
          icon="check"
          detail={error ? "Dados indisponíveis" : "Contas concluídas"}
          loading={loading}
        />
        <SummaryCard
          label="Próximo vencimento"
          value={error ? "—" : nextDue ? dateLabel(nextDue) : "Nenhum"}
          icon="wallet"
          detail={
            error
              ? "Dados indisponíveis"
              : nextDue
                ? "Entre as contas pendentes"
                : "Sem vencimentos pendentes"
          }
          loading={loading}
        />
      </section>
      {error && (
        <div className="notice error" role="alert">
          {error}{" "}
          <button
            className="button"
            style={{ marginLeft: 10 }}
            onClick={() => void loadAccounts()}
          >
            Tentar novamente
          </button>
        </div>
      )}
      {success && (
        <div className="notice" role="status">
          {success}
        </div>
      )}
      <div className="transactions-layout">
        <form
          ref={formRef}
          className="panel"
          onSubmit={submit}
          id="account-form"
        >
          <div className="panel-header">
            <div>
              <h2>{editingId ? `Editar ${noun}` : `Nova ${noun}`}</h2>
              <p>
                {editingId
                  ? "Atualize os dados do lançamento."
                  : "Preencha os dados para registrar."}
              </p>
            </div>
          </div>
          <div className="form-grid">
            <label className="field full">
              Descrição
              <input
                required
                maxLength={160}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={
                  incoming
                    ? "Ex.: Cliente ou projeto"
                    : "Ex.: Fornecedor ou serviço"
                }
              />
            </label>
            <label className="field">
              Valor (R$)
              <input
                required
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0,00"
              />
            </label>
            <label className="field">
              Vencimento
              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </label>
            <label className="field full">
              Situação
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as BillStatus)
                }
              >
                {statusOptions}
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="button primary" type="submit" disabled={saving}>
              {saving
                ? "Salvando..."
                : editingId
                  ? "Salvar alterações"
                  : `Adicionar ${noun}`}
            </button>
            {editingId && (
              <button className="button" type="button" onClick={resetForm}>
                Cancelar
              </button>
            )}
          </div>
        </form>
        <section className="panel" aria-label="Lançamentos">
          <div className="panel-header">
            <div>
              <h2>Lançamentos</h2>
              <p>
                {filtered.length}{" "}
                {filtered.length === 1
                  ? "registro encontrado"
                  : "registros encontrados"}
              </p>
            </div>
            <button
              className="button"
              type="button"
              onClick={() => void loadAccounts()}
              disabled={loading}
            >
              <Icon name="refresh" size={15} />
              <span>Atualizar</span>
            </button>
          </div>
          <div className="toolbar">
            <div className="search-box">
              <Icon name="search" size={17} />
              <input
                className="filter-input"
                aria-label="Pesquisar contas"
                placeholder="Buscar por descrição..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
            <select
              className="filter-select"
              aria-label="Filtrar situação"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">Todas as situações</option>
              {statusOptions}
            </select>
            <select
              className="filter-select"
              aria-label="Ordenar lançamentos"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="due-asc">Vencimento ↑</option>
              <option value="due-desc">Vencimento ↓</option>
              <option value="newest">Mais recentes</option>
              <option value="amount-desc">Maior valor</option>
              <option value="amount-asc">Menor valor</option>
            </select>
          </div>
          <div className="toolbar">
            <label className="field">
              De
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => {
                  setDateFrom(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            <label className="field">
              Até
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => {
                  setDateTo(event.target.value);
                  setPage(1);
                }}
              />
            </label>
            {(dateFrom || dateTo || search || statusFilter !== "ALL") && (
              <button
                className="button"
                type="button"
                onClick={() => {
                  setDateFrom("");
                  setDateTo("");
                  setSearch("");
                  setStatusFilter("ALL");
                  setPage(1);
                }}
              >
                Limpar filtros
              </button>
            )}
          </div>
          {loading ? (
            <div aria-label="Carregando lançamentos">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
            </div>
          ) : !visible.length ? (
            <EmptyState
              title={
                accounts.length
                  ? "Nenhum resultado"
                  : "Nenhuma conta cadastrada"
              }
              description={
                accounts.length
                  ? "Ajuste os filtros para encontrar lançamentos."
                  : `Adicione sua primeira ${noun} no formulário.`
              }
            />
          ) : (
            <>
              <div className="table-wrap responsive">
                <table>
                  <thead>
                    <tr>
                      <th>Descrição</th>
                      <th>Vencimento</th>
                      <th>Situação</th>
                      <th>Valor</th>
                      <th>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((account) => (
                      <tr key={account.id}>
                        <td>
                          <strong>{account.name}</strong>
                          <small>
                            Adicionada em {dateLabel(account.createdAt)}
                          </small>
                        </td>
                        <td>{dateLabel(account.dueDate)}</td>
                        <td>{statusControl(account)}</td>
                        <td
                          className={`amount ${incoming ? "positive" : "negative"}`}
                        >
                          {money(account.amount)}
                        </td>
                        <td>{actions(account)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mobile-records">
                {visible.map((account) => (
                  <article className="mobile-record" key={account.id}>
                    <div className="mobile-record-top">
                      <strong>{account.name}</strong>
                      <span
                        className={`amount ${incoming ? "positive" : "negative"}`}
                      >
                        {money(account.amount)}
                      </span>
                    </div>
                    <p>Vencimento: {dateLabel(account.dueDate)}</p>
                    <div className="mobile-record-bottom">
                      {statusControl(account)}
                      {actions(account)}
                    </div>
                  </article>
                ))}
              </div>
              <div className="pagination">
                <span>
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  className="button"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Anterior
                </button>
                <button
                  className="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Próxima
                </button>
              </div>
            </>
          )}
        </section>
      </div>
      {selected && (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletingId)
              setDeleteId(null);
          }}
        >
          <section
            className="dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
          >
            <h2 id="delete-title">Excluir {noun}?</h2>
            <p id="delete-description">
              O lançamento <strong>{selected.name}</strong> será excluído
              permanentemente. Esta ação não pode ser desfeita.
            </p>
            {deleteError && (
              <div className="notice error" role="alert">
                {deleteError}
              </div>
            )}
            <div className="dialog-actions">
              <button
                className="button"
                autoFocus
                disabled={!!deletingId}
                onClick={() => setDeleteId(null)}
              >
                Cancelar
              </button>
              <button
                className="button danger"
                disabled={!!deletingId}
                onClick={() => void remove(selected)}
              >
                {deletingId ? "Excluindo..." : "Sim, excluir"}
              </button>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
