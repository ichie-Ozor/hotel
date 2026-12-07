import React, { useState } from "react";
import { HiOutlineUserGroup, HiOutlineRefresh, HiOutlineSearch } from "react-icons/hi";
import {
  Page,
  PageHeader,
  Card,
  Button,
  Modal,
  inputClass,
  DataTable,
  Spinner,
  EmptyState,
  money,
  shortDate,
  titleCase,
  listFrom,
  useFinanceResource,
} from "./ui";
import financeService from "../../services/finance/finance";

export default function Folios() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [detail, setDetail] = useState(null);
  const folios = useFinanceResource(
    () => financeService.getFolios({ search: search || undefined, status: status || undefined, limit: 100 }),
    [search, status],
    { folios: [] },
  );
  const detailResource = useFinanceResource(
    () => (detail ? financeService.getFolio(detail._id) : Promise.resolve(null)),
    [detail?._id],
  );

  const rows = listFrom(folios.data, "folios", "stays", "records");
  const charges = listFrom(
    detailResource.data?.folio || detailResource.data,
    "charges",
    "items",
    "transactions",
  );

  return (
    <Page>
      <PageHeader
        title="Guest Folios"
        subtitle="Outstanding guest balances, deposits and charges mirrored from reception."
        icon={<HiOutlineUserGroup className="w-5 h-5" />}
        actions={<Button variant="secondary" onClick={folios.reload}><HiOutlineRefresh className="w-4 h-4" /> Refresh</Button>}
      />

      <Card>
        <div className="flex flex-wrap gap-2 mb-3">
          <div className="relative flex-1 min-w-[220px]">
            <HiOutlineSearch className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search guest or folio" className={`${inputClass} pl-9`} />
          </div>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass + " max-w-[180px]"}>
            <option value="">All folios</option>
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        {folios.loading ? (
          <Spinner label="Loading guest folios" />
        ) : folios.error ? (
          <EmptyState icon="⚠️" title="Could not load folios" message={folios.error} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(row) => row._id || row.folioNumber}
            empty="No guest folios found."
            columns={[
              { key: "folioNumber", label: "Folio", render: (row) => <button type="button" onClick={() => setDetail(row)} className="font-mono text-xs font-semibold text-emerald-700 hover:underline">{row.folioNumber || row.stayNumber || String(row._id).slice(-6)}</button> },
              { key: "guest", label: "Guest", render: (row) => row.guestName || row.guest?.name || row.guest?.firstName || "—" },
              { key: "room", label: "Room", render: (row) => row.roomNumber || row.room?.number || "—" },
              { key: "status", label: "Status", render: (row) => titleCase(row.status) },
              { key: "totalCharges", label: "Charges", align: "right", render: (row) => money(row.totalCharges ?? row.chargesTotal ?? row.charges) },
              { key: "balance", label: "Balance", align: "right", render: (row) => <span className="font-semibold">{money(row.balance ?? row.outstandingBalance)}</span> },
              { key: "checkIn", label: "Check-in", render: (row) => shortDate(row.checkInDate || row.checkIn || row.createdAt) },
            ]}
          />
        )}
      </Card>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.folioNumber || "Guest folio"} subtitle={detail?.guestName || detail?.guest?.name} width="max-w-3xl">
        {detailResource.loading ? (
          <Spinner label="Loading folio" />
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <p><span className="text-slate-400">Charges:</span> {money(detail?.totalCharges ?? detail?.chargesTotal)}</p>
              <p><span className="text-slate-400">Balance:</span> {money(detail?.balance ?? detail?.outstandingBalance)}</p>
              <p><span className="text-slate-400">Status:</span> {titleCase(detail?.status)}</p>
              <p><span className="text-slate-400">Room:</span> {detail?.roomNumber || detail?.room?.number || "—"}</p>
            </div>
            <DataTable
              rows={charges}
              rowKey={(row) => row._id}
              empty="No folio charges returned."
              columns={[
                { key: "date", label: "Date", render: (row) => shortDate(row.date || row.createdAt) },
                { key: "description", label: "Description", render: (row) => row.description || row.name },
                { key: "department", label: "Department", render: (row) => titleCase(row.department || row.sourceType) },
                { key: "amount", label: "Amount", align: "right", render: (row) => money(row.amount) },
              ]}
            />
          </div>
        )}
      </Modal>
    </Page>
  );
}
