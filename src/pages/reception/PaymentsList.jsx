import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { paymentService } from "../../services/reception/paymentService";
import { errorMessage } from "../../services/reception/http";
import { formatCurrency } from "../../utils/formatCurrency";
import {
  PageHeader,
  Panel,
  Modal,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
  buttonPrimary,
  buttonSecondary,
} from "./components/ReceptionWidgets";

const METHODS = ["CASH", "POS", "BANK_TRANSFER", "CARD", "OTHER"];

export default function PaymentsList() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("");
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await paymentService.getPayments({ page, limit: 10, q, method });
        setData(res.data.data);
      } catch (error) {
        toast.error(errorMessage(error, "Failed to load payments"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, q, method]);

  const openReceipt = async (payment, reprint = false) => {
    try {
      const res = reprint
        ? await paymentService.reprintReceipt(payment._id)
        : await paymentService.getReceipt(payment._id);
      setReceipt(res.data.data);
      if (reprint) toast.success("Receipt reprinted (logged)");
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load receipt"));
    }
  };

  return (
    <div>
      <PageHeader
        title="Payments received"
        description="Every payment taken at the front desk, with a receipt you can print again."
        actions={
          <>
            <input
              className={`${inputClass} md:w-56`}
              placeholder="Search receipt or reference"
              value={q}
              onChange={(event) => {
                setPage(1);
                setQ(event.target.value);
              }}
            />
            <select
              className={`${inputClass} md:w-40`}
              value={method}
              onChange={(event) => {
                setPage(1);
                setMethod(event.target.value);
              }}
            >
              <option value="">All methods</option>
              {METHODS.map((value) => (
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
                <th className={thClass}>Receipt</th>
                <th className={thClass}>Guest</th>
                <th className={thClass}>Room</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Method</th>
                <th className={thClass}>Amount</th>
                <th className={thClass}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={7} message="Loading payments…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={7} message="No payments recorded yet." />
              ) : (
                data.records.map((payment) => (
                  <tr key={payment._id} className="hover:bg-slate-50">
                    <td className={tdClass}>{payment.paymentNumber}</td>
                    <td className={tdClass}>
                      {payment.guest?.firstName} {payment.guest?.lastName}
                    </td>
                    <td className={tdClass}>
                      {payment.stay?.room?.roomNumber
                        ? `Room ${payment.stay.room.roomNumber}`
                        : "—"}
                    </td>
                    <td className={tdClass}>
                      {new Date(payment.date).toLocaleString("en-NG")}
                    </td>
                    <td className={tdClass}>{payment.method.replace(/_/g, " ")}</td>
                    <td className={`${tdClass} font-semibold text-slate-800`}>
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className={tdClass}>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => openReceipt(payment)}
                        >
                          Receipt
                        </button>
                        <button
                          type="button"
                          className={buttonPrimary}
                          onClick={() => openReceipt(payment, true)}
                        >
                          Reprint
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination pagination={data.pagination} onChange={setPage} />
      </Panel>

      <Modal
        open={Boolean(receipt)}
        title="Payment receipt"
        onClose={() => setReceipt(null)}
        footer={
          <button
            type="button"
            className={buttonPrimary}
            onClick={() => window.print()}
          >
            Print
          </button>
        }
      >
        {receipt && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-dashed border-slate-200 pb-2">
              <span className="text-slate-500">Receipt number</span>
              <span className="font-semibold">{receipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date</span>
              <span>{new Date(receipt.issuedAt).toLocaleString("en-NG")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Guest</span>
              <span>{receipt.guest?.name || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Room</span>
              <span>{receipt.stay?.roomNumber || "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Method</span>
              <span>{receipt.method?.replace(/_/g, " ")}</span>
            </div>
            {receipt.reference && (
              <div className="flex justify-between">
                <span className="text-slate-500">Reference</span>
                <span>{receipt.reference}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-slate-200 pt-2">
              <span className="text-slate-500">Amount paid</span>
              <span className="font-bold text-lg">
                {formatCurrency(receipt.amount)}
              </span>
            </div>
            {receipt.folio && (
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-600 border-t border-slate-100 pt-3">
                <div>
                  <p className="uppercase tracking-wide text-slate-400">Charges</p>
                  <p>{formatCurrency(receipt.folio.totalCharges)}</p>
                </div>
                <div>
                  <p className="uppercase tracking-wide text-slate-400">Paid</p>
                  <p>{formatCurrency(receipt.folio.totalPayments)}</p>
                </div>
                <div>
                  <p className="uppercase tracking-wide text-slate-400">Balance</p>
                  <p>{formatCurrency(receipt.folio.balance)}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
