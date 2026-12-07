import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { activityService } from "../../services/reception/activityService";
import { errorMessage } from "../../services/reception/http";
import {
  PageHeader,
  Panel,
  Pagination,
  EmptyRow,
  thClass,
  tdClass,
  inputClass,
} from "./components/ReceptionWidgets";

const RECORD_TYPES = [
  "Guest",
  "Reservation",
  "Stay",
  "Folio",
  "FolioItem",
  "Payment",
  "Room",
  "ReceptionSettings",
];

export default function ActivityLog() {
  const [data, setData] = useState({ records: [], pagination: null });
  const [page, setPage] = useState(1);
  const [recordType, setRecordType] = useState("");
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await activityService.getActivity({
          page,
          limit: 20,
          recordType,
          action,
        });
        setData(res.data.data);
      } catch (error) {
        toast.error(errorMessage(error, "Failed to load activity log"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [page, recordType, action]);

  return (
    <div>
      <PageHeader
        title="Activity log"
        subtitle="Every reception action, who performed it and when"
        actions={
          <>
            <select
              className={`${inputClass} md:w-44`}
              value={recordType}
              onChange={(event) => {
                setPage(1);
                setRecordType(event.target.value);
              }}
            >
              <option value="">All records</option>
              {RECORD_TYPES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <input
              className={`${inputClass} md:w-52`}
              placeholder="Filter by action"
              value={action}
              onChange={(event) => {
                setPage(1);
                setAction(event.target.value);
              }}
            />
          </>
        }
      />

      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>User</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Record</th>
                <th className={thClass}>Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <EmptyRow colSpan={5} message="Loading activity…" />
              ) : data.records.length === 0 ? (
                <EmptyRow colSpan={5} message="No activity recorded yet." />
              ) : (
                data.records.map((entry) => (
                  <tr key={entry._id} className="hover:bg-slate-50 align-top">
                    <td className={tdClass}>
                      {new Date(entry.timestamp).toLocaleString("en-NG")}
                    </td>
                    <td className={tdClass}>
                      {entry.user
                        ? `${entry.user.firstName} ${entry.user.lastName}`
                        : "System"}
                      <div className="text-xs text-slate-500">
                        {entry.user?.role || ""}
                      </div>
                    </td>
                    <td className={tdClass}>
                      <span className="font-medium text-slate-800">
                        {entry.action.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className={tdClass}>{entry.recordType}</td>
                    <td className={tdClass}>
                      <code className="block max-w-xs truncate text-xs text-slate-500">
                        {entry.details ? JSON.stringify(entry.details) : "—"}
                      </code>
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
