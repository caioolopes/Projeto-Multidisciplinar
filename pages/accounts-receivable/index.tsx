import AccountsPage from "../../components/AccountsPage";
import type { Account, BillStatus } from "../../components/finance";

export function somaPorStatus(accounts: Account[], status: BillStatus): number {
  return accounts
    .filter((account) => account.status === status)
    .reduce((total, account) => total + Number(account.amount), 0);
}

export default function AccountsReceivablePage() {
  return <AccountsPage kind="receivable" />;
}
