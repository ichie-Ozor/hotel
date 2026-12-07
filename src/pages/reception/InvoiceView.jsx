import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { invoiceService } from "../../services/reception/invoiceService.jsx";
import { formatCurrency } from "../../utils/formatCurrency";
import { HiOutlinePrinter } from "react-icons/hi";
import toast from "react-hot-toast";
import { getApi } from "../../utils/api.jsx";

export default function InvoiceView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const queryString = new URLSearchParams(id).toString();
    const url = queryString
      ? `/reception/invoices?${queryString}`
      : "/reception/invoices";

    try {
      getApi(
        url,
        (resp) => {
          console.log(resp, "respomse");
          setInvoice(resp.data.data);
        },
        (err) => {
          console.log(err, "error");
        },
      );
    } catch (err) {
      console.log(err, "error");
    } finally {
      setLoading(false);
    }
  }, [id]);

  const handlePrint = () => window.print();

  if (loading)
    return (
      <div className="text-center py-12 text-slate-500">Loading invoice...</div>
    );
  if (!invoice)
    return (
      <div className="text-center py-12 text-rose-600">Invoice not found</div>
    );

  return (
    <div>
      <div className="flex justify-between items-center mb-6 no-print">
        <button
          onClick={() => navigate(-1)}
          className="text-sm text-slate-500 hover:text-slate-700"
        >
          ← Back
        </button>
        <button
          onClick={handlePrint}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center gap-2"
        >
          <HiOutlinePrinter /> Print Invoice
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-8 max-w-3xl mx-auto print-area">
        {/* Header */}
        <div className="flex justify-between items-start mb-8 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-primary-700">HMS HOTEL</h1>
            <p className="text-sm text-slate-500 mt-1">
              123 Victoria Island, Lagos
            </p>
            <p className="text-sm text-slate-500">+234 800 000 0000</p>
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-slate-800">INVOICE</h2>
            <p className="text-sm text-slate-600 mt-1">
              {invoice.invoiceNumber}
            </p>
            <p className="text-sm text-slate-500">
              Issued: {new Date(invoice.issuedAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Guest Info */}
        <div className="mb-6">
          <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
            Billed To
          </p>
          <p className="font-semibold text-slate-800">
            {invoice.guest?.firstName} {invoice.guest?.lastName}
          </p>
          <p className="text-sm text-slate-600">{invoice.guest?.phone}</p>
          <p className="text-sm text-slate-600">{invoice.guest?.email}</p>
        </div>

        {/* Items Table */}
        <table className="w-full text-sm mb-6">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-3 py-2 text-left">Description</th>
              <th className="px-3 py-2 text-center">Qty</th>
              <th className="px-3 py-2 text-right">Unit Price</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.items?.map((item) => (
              <tr key={item._id}>
                <td className="px-3 py-2 text-slate-800">{item.description}</td>
                <td className="px-3 py-2 text-center text-slate-600">
                  {item.quantity}
                </td>
                <td className="px-3 py-2 text-right text-slate-600">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="px-3 py-2 text-right font-medium text-slate-800">
                  {formatCurrency(item.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="border-t border-slate-200 pt-4 space-y-2 max-w-xs ml-auto">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Subtotal:</span>{" "}
            <span className="text-slate-800">
              {formatCurrency(invoice.subtotal)}
            </span>
          </div>
          {invoice.discount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Discount:</span>{" "}
              <span className="text-slate-800">
                -{formatCurrency(invoice.discount)}
              </span>
            </div>
          )}
          {invoice.tax > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Tax:</span>{" "}
              <span className="text-slate-800">
                {formatCurrency(invoice.tax)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-base font-bold border-t border-slate-200 pt-2">
            <span className="text-slate-800">Total:</span>{" "}
            <span className="text-slate-800">
              {formatCurrency(invoice.total)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-600">Paid:</span>{" "}
            <span className="text-emerald-600">
              {formatCurrency(invoice.amountPaid)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold border-t border-slate-200 pt-2">
            <span className="text-slate-800">Balance Due:</span>
            <span
              className={
                invoice.balance > 0 ? "text-rose-600" : "text-emerald-600"
              }
            >
              {formatCurrency(invoice.balance)}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 text-center text-xs text-slate-500">
          <p>Thank you for staying with us!</p>
          <p className="mt-1">
            Payment Status:{" "}
            <span className="font-semibold">{invoice.paymentStatus}</span>
          </p>
        </div>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .print-area { border: none !important; box-shadow: none !important; max-width: 100% !important; }
        }
      `}</style>
    </div>
  );
}
