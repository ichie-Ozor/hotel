import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { invoiceService } from "../../services/reception/invoiceService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  StatusBadge,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const STATUSES = ["UNPAID", "PARTIALLY_PAID", "PAID", "VOID"];

export default function InvoicesList() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await invoiceService.getInvoices({
          page,
          limit: 10,
          q,
          paymentStatus,
        });
        setData(res.data.data);
      } catch (error) {
        toast.error(errorMessage(error, "Failed to load invoices"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, q, paymentStatus]);

  return (
    <div>
      <PageHeader
        title="Invoices & receipts"
        description="Guest invoices with tax, discount and the payment status."
        actions={
          <>
            <input
              className={`${inputClass} md:w-56`}
              placeholder="Search invoice number"
              value={q}
              onChange={(event) => {
                setPage(1);
                setQ(event.target.value);
              }}
            />
            <select
              className={`${inputClass} md:w-44`}
              value={paymentStatus}
              onChange={(event) => {
                setPage(1);
                setPaymentStatus(event.target.value);
              }}
            >
              <option value="">All statuses</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </>
        }
      />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>Invoice</th>
                <th className={thClass}>Guest</th>
                <th className={thClass}>Issued</th>
                <th className={thClass}>Subtotal</th>
                <th className={thClass}>Tax</th>
                <th className={thClass}>Total</th>
                <th className={thClass}>Balance</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={9} message="Loading invoices…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={9} message="No invoices issued yet." />
              ) : (
                data.records.map((invoice) => (
                  <tr key={invoice._id} className="hover:bg-slate-50">
                    <td className={tdClass}>{invoice.invoiceNumber}</td>
                    <td className={tdClass}>
                      {invoice.guest?.firstName} {invoice.guest?.lastName}
                    </td>
                    <td className={tdClass}>
                      {new Date(invoice.issuedAt).toLocaleDateString("en-NG")}
                    </td>
                    <td className={tdClass}>{formatCurrency(invoice.subtotal)}</td>
                    <td className={tdClass}>{formatCurrency(invoice.tax)}</td>
                    <td className={`${tdClass} font-semibold text-slate-800`}>
                      {formatCurrency(invoice.total)}
                    </td>
                    <td className={tdClass}>{formatCurrency(invoice.balance)}</td>
                    <td className={tdClass}>
                      <StatusBadge status={invoice.paymentStatus} />
                    </td>
                    <td className={tdClass}>
                      <Link
                        className={buttonSecondary}
                        to={`/reception/invoices/${invoice._id}`}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </Panel>
    </div>
  );
}
