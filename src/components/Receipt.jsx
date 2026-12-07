import { formatCurrency } from "../utils/formatCurrency";
import { HiOutlinePrinter } from "react-icons/hi";

export default function Receipt({ payment, guest, onClose }) {
  const handlePrint = () => window.print();

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4 no-print">
      <div className="bg-white rounded-xl shadow-xl max-w-sm w-full">
        <div className="p-6 print-area">
          <div className="text-center mb-4 pb-4 border-b border-dashed border-slate-300">
            <h2 className="text-lg font-bold text-primary-700">HMS HOTEL</h2>
            <p className="text-xs text-slate-500">123 Victoria Island, Lagos</p>
            <p className="text-xs text-slate-500">+234 800 000 0000</p>
          </div>

          <h3 className="text-center font-bold text-slate-800 mb-3">
            PAYMENT RECEIPT
          </h3>

          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between">
              <span className="text-slate-600">Receipt #:</span>{" "}
              <span className="font-medium text-slate-800">
                {payment.paymentNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Date:</span>{" "}
              <span className="text-slate-800">
                {new Date(payment.date).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Guest:</span>{" "}
              <span className="text-slate-800">
                {guest?.firstName} {guest?.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Method:</span>{" "}
              <span className="text-slate-800">{payment.method}</span>
            </div>
            {payment.reference && (
              <div className="flex justify-between">
                <span className="text-slate-600">Reference:</span>{" "}
                <span className="text-slate-800">{payment.reference}</span>
              </div>
            )}
          </div>

          <div className="border-t border-dashed border-slate-300 pt-3 mb-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-slate-600">Amount Paid:</span>
              <span className="text-xl font-bold text-emerald-600">
                {formatCurrency(payment.amount)}
              </span>
            </div>
          </div>

          <p className="text-center text-xs text-slate-500 pt-3 border-t border-dashed border-slate-300">
            Thank you for your payment!
          </p>
        </div>

        <div className="p-4 border-t border-slate-100 flex gap-2 no-print">
          <button
            onClick={handlePrint}
            className="flex-1 bg-primary-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-primary-700 flex items-center justify-center gap-2"
          >
            <HiOutlinePrinter /> Print
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-lg text-sm font-medium hover:bg-slate-200"
          >
            Close
          </button>
        </div>

        <style>{`
          @media print {
            .no-print { display: none !important; }
            body { background: white !important; }
            .print-area { padding: 0 !important; }
          }
        `}</style>
      </div>
    </div>
  );
}
