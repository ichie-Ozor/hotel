import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { HiOutlineUserAdd } from "react-icons/hi";
import { kitchenService } from "../../services/kitchen/kitchen";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SectionTitle,
  Spinner,
  formatMinutes,
  inputClass,
} from "./ui";

export default function KitchenStaff() {
  const [staff, setStaff] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [stations, setStations] = useState([]);
  const [range, setRange] = useState("WEEK");
  const [loading, setLoading] = useState(true);
  const [assignOpen, setAssignOpen] = useState(false);
  const [stationId, setStationId] = useState("");
  const [selected, setSelected] = useState([]);

  const load = async () => {
    try {
      const [staffList, stationList, performanceList] = await Promise.all([
        kitchenService.getStaff().catch(() => []),
        kitchenService.getStations().catch(() => []),
        kitchenService.getStaffPerformance({ range }).catch(() => []),
      ]);
      setStaff(staffList || []);
      setStations(stationList || []);
      setPerformance(performanceList || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load kitchen staff");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [range]);

  const startAssignment = (station) => {
    setStationId(station._id);
    setSelected((station.assignedStaff || []).map((member) => member._id));
    setAssignOpen(true);
  };

  const save = async () => {
    try {
      await kitchenService.assignStaffToStation(stationId, selected);
      toast.success("Station team updated");
      setAssignOpen(false);
      load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update station team");
    }
  };

  if (loading) return <Spinner label="Loading kitchen staff" />;

  const performanceById = new Map(performance.map((row) => [String(row.userId), row]));

  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Kitchen Staff"
        subtitle="Chefs, station assignments and preparation performance"
        icon="👨‍🍳"
        actions={
          <>
            <select className={`${inputClass} w-auto`} value={range} onChange={(event) => setRange(event.target.value)}>
              {["TODAY", "WEEK", "MONTH"].map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <Button variant="secondary" onClick={load}>Refresh</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2 overflow-hidden">
          <div className="p-4"><SectionTitle>Kitchen team</SectionTitle></div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Staff</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Stations</th>
                  <th className="px-4 py-3 text-center">Done</th>
                  <th className="px-4 py-3 text-center">Avg prep</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.map((member, index) => {
                  const stats = performanceById.get(String(member._id)) || {};
                  return (
                    <motion.tr
                      key={member._id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{member.name}</p>
                        <p className="text-[11px] text-slate-400">{member.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 capitalize">
                        {(member.kitchenRole || member.role || "").replace(/_/g, " ").toLowerCase()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(member.stations || []).map((station) => (
                            <Badge key={station._id} tone="blue">{station.name}</Badge>
                          ))}
                          {!member.stations?.length && <span className="text-xs text-slate-400">Unassigned</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-emerald-600">
                        {stats.completedOrders || 0}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-500">
                        {formatMinutes(stats.avgPreparationMinutes || 0)}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {staff.length === 0 && (
            <EmptyState icon="👨‍🍳" title="No kitchen staff yet" message="Create KITCHEN users in User Management, then assign them to stations." />
          )}
        </Card>

        <Card className="p-4">
          <SectionTitle>Station teams</SectionTitle>
          <div className="space-y-2">
            {stations.map((station) => (
              <div key={station._id} className="border border-slate-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">{station.name}</p>
                  <Button variant="secondary" onClick={() => startAssignment(station)}>
                    <HiOutlineUserAdd className="w-4 h-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {(station.assignedStaff || []).map((member) => (
                    <Badge key={member._id} tone="slate">
                      {member.firstName} {member.lastName}
                    </Badge>
                  ))}
                  {!station.assignedStaff?.length && (
                    <span className="text-[11px] text-slate-400">No chefs assigned</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-4">
        <Card className="p-4">
          <SectionTitle>Performance breakdown</SectionTitle>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {performance.map((row) => (
              <div key={row.userId} className="rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-semibold text-slate-800">{row.name}</p>
                <p className="text-[11px] text-slate-400 capitalize">{(row.kitchenRole || "chef").replace(/_/g, " ")}</p>
                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <p>Assigned: <strong>{row.assignedOrders || 0}</strong></p>
                  <p>Completed: <strong className="text-emerald-600">{row.completedOrders || 0}</strong></p>
                  <p>Cancelled: <strong className="text-rose-600">{row.cancelledOrders || 0}</strong></p>
                  <p>Avg prep: <strong>{formatMinutes(row.avgPreparationMinutes || 0)}</strong></p>
                  <p>Wastage: <strong className="text-amber-600">{row.wastageRecords || 0}</strong></p>
                </div>
              </div>
            ))}
            {performance.length === 0 && <EmptyState icon="📈" title="No performance data in this range" />}
          </div>
        </Card>
      </div>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign station team">
        <Field label="Station">
          <select className={inputClass} value={stationId} onChange={(event) => setStationId(event.target.value)}>
            {stations.map((station) => (
              <option key={station._id} value={station._id}>{station.name}</option>
            ))}
          </select>
        </Field>
        <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
          {staff.map((member) => (
            <label key={member._id} className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2">
              <span className="text-sm text-slate-700">{member.name}</span>
              <input
                type="checkbox"
                checked={selected.includes(member._id)}
                onChange={(event) =>
                  setSelected((current) =>
                    event.target.checked
                      ? [...current, member._id]
                      : current.filter((id) => id !== member._id),
                  )
                }
              />
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <Button variant="secondary" onClick={() => setAssignOpen(false)}>Cancel</Button>
          <Button onClick={save}>Save team</Button>
        </div>
      </Modal>
    </div>
  );
}
