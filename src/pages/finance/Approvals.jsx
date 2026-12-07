import React from "react";
import { HiOutlineCheckCircle, HiOutlineRefresh } from "react-icons/hi";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Page,
  PageHeader,
  Card,
  Button,
  DataTable,
  Spinner,
  EmptyState,
  money,
  shortDate,
  listFrom,
  FinanceStatus,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

const SECTIONS = [
  { key: "expenses", label: "Expenses", approve: (id) => financeService.approveExpense(id, { approve: true }) },
  { key: "invoices", label: "Invoices", approve: (id) => financeService.approveInvoice(id) },
  { key: "budgets", label: "Budgets", approve: (id) => financeService.approveBudget(id) },
  { key: "payrolls", label: "Payroll", approve: (id) => financeService.approvePayroll(id) },
  { key: "shifts", label: "Cashier shifts", approve: (id) => financeService.approveShift(id, { approve: true }) },
];

export default function Approvals() {
  const approvals = useFinanceResource(() => financeService.getApprovals(), []);
  const data = approvals.data || {};

  const totalPending = SECTIONS.reduce(
    (sum, section) => sum + listFrom(data, section.key, `${section.key}Pending`).length,
    0,
  );

  const act = async (fn, message) => {
    try {
      await fn();
      toast.success(message);
      approvals.reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed");
    }
  };

  return (
    <Page>
      <PageHeader
        title="Approvals"
        subtitle="Everything waiting on a finance sign-off, in one queue."
        icon={<HiOutlineCheckCircle className="w-5 h-5" />}
        actions={<Button variant="secondary" onClick={approvals.reload}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>}
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {SECTIONS.map((section, index) => {
          const count = listFrom(data, section.key, `${section.key}Pending`).length;
          return (
            <motion.div
              key={section.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="bg-white border border-slate-200 rounded-xl p-3"
            >
              <p className="text-[11px] uppercase text-slate-400 font-semibold">{section.label}</p>
              <p className={`text-xl font-bold mt-1 ${count ? "text-amber-600" : "text-slate-300"}`}>{count}</p>
            </motion.div>
          );
        })}
      </div>

      {approvals.loading ? (
        <Spinner label="Loading approvals" />
      ) : approvals.error ? (
        <EmptyState icon="⚠️" title="Could not load approvals" message={approvals.error} />
      ) : totalPending === 0 ? (
        <EmptyState icon="✅" title="Nothing waiting" message="Every finance document is approved or posted." />
      ) : (
        SECTIONS.map((section) => {
          const rows = listFrom(data, section.key, `${section.key}Pending`);
          if (!rows.length) return null;
          return (
            <Card key={section.key}>
              <h3 className="text-sm font-bold text-slate-800 mb-3">{section.label}</h3>
              <DataTable
                rows={rows}
                rowKey={(row) => row._id}
                empty="Nothing pending."
                columns={[
                  {
                    key: "reference",
                    label: "Reference",
                    render: (row) =>
                      row.expenseNumber || row.invoiceNumber || row.payrollNumber ||
                      row.name || row.shiftNumber || String(row._id).slice(-6),
                  },
                  { key: "partyName", label: "Party", render: (row) => row.partyName || row.payee || row.lender || "—" },
                  { key: "date", label: "Date", render: (row) => shortDate(row.expenseDate || row.issueDate || row.createdAt) },
                  {
                    key: "amount",
                    label: "Amount",
                    align: "right",
                    render: (row) => money(row.totalAmount ?? row.total ?? row.totals?.net ?? row.totalBudget ?? row.variance),
                  },
                  { key: "status", label: "Status", render: (row) => <FinanceStatus status={row.status || "PENDING"} /> },
                  {
                    key: "actions",
                    label: "",
                    align: "right",
                    render: (row) => (
                      <Button className="px-2 py-1 text-[11px]" onClick={() => act(() => section.approve(row._id), `${section.label} approved`)}>
                        Approve
                      </Button>
                    ),
                  },
                ]}
              />
            </Card>
          );
        })
      )}
    </Page>
  );
}
