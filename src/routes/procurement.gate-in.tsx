import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Plus, Search, Truck } from "lucide-react";
import { AppShell } from "@/components/erp/AppShell";
import { Field, inputClass, ProcurementWorkspace, SelectField, WorkflowNotice } from "@/components/erp/ProcurementWorkspace";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { KpiCard, PageHeader, Panel, Pill, Td, Th } from "@/components/erp/primitives";
import { qcCases } from "@/lib/erp-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/procurement/gate-in")({
  head: () => ({ meta: [{ title: "Gate Entry — UKNITEX Procurement" }] }),
  component: GateEntry,
});

type GateStatus = "Expected" | "In yard" | "Received" | "Exited";
type GateRow = { id: string; time: string; supplier: string; po: string; vehicle: string; driver: string; challan: string; status: GateStatus };

const demoRows: GateRow[] = [
  { id: "GE-2026-0042", time: "09:20", supplier: "Star Vihan Industries", po: "PO-2026-0018", vehicle: "GJ 05 BX 4102", driver: "Mahesh Patel", challan: "CH-8841", status: "In yard" },
  { id: "GE-2026-0041", time: "10:15", supplier: "Shri Ganesh Mills", po: "PO-2026-0022", vehicle: "GJ 03 AX 2250", driver: "Ramesh Solanki", challan: "CH-8837", status: "Expected" },
  { id: "GE-2026-0040", time: "08:35", supplier: "Deep Universal Knit Mills", po: "PO-2026-0023", vehicle: "GJ 01 CV 9077", driver: "Sanjay Shah", challan: "CH-8829", status: "Received" },
  { id: "GE-2026-0039", time: "Yesterday", supplier: "ABC Textiles", po: "PO-2026-0024", vehicle: "GJ 05 DK 3041", driver: "Kishan Parmar", challan: "CH-8790", status: "Exited" },
];

const suppliers = Array.from(new Set(qcCases.map((row) => row.supplier))).sort();
const orders = Array.from(new Set(qcCases.map((row) => row.po).filter((value) => value !== "—")));
const statusTone = (status: GateStatus) => status === "In yard" ? "warn" : status === "Received" || status === "Exited" ? "success" : "info";

function GateEntry() {
  const [rows, setRows] = useState(demoRows);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [formOpen, setFormOpen] = useState(false);
  const [nextId, setNextId] = useState(43);
  const [message, setMessage] = useState("");
  const [supplier, setSupplier] = useState("");
  const [po, setPo] = useState("none");
  const [vehicle, setVehicle] = useState("");
  const [driver, setDriver] = useState("");
  const [mobile, setMobile] = useState("");
  const [challan, setChallan] = useState("");
  const [expectedAt, setExpectedAt] = useState("2026-12-24T11:30");

  const filtered = useMemo(() => rows.filter((row) => {
    const value = `${row.id} ${row.supplier} ${row.po} ${row.vehicle} ${row.driver} ${row.challan}`.toLowerCase();
    return (statusFilter === "All" || row.status === statusFilter) && value.includes(query.trim().toLowerCase());
  }), [rows, query, statusFilter]);

  const submitArrival = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supplier.trim() || !vehicle.trim() || !driver.trim()) {
      setMessage("Enter a supplier, vehicle number and driver name to register the arrival.");
      return;
    }
    const row: GateRow = {
      id: `GE-2026-${String(nextId).padStart(4, "0")}`,
      time: new Date(expectedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      supplier: supplier.trim(),
      po: po === "none" ? "—" : po,
      vehicle: vehicle.trim().toUpperCase(),
      driver: driver.trim(),
      challan: challan.trim() || "—",
      status: "In yard",
    };
    setRows((current) => [row, ...current]);
    setNextId((current) => current + 1);
    setMessage(`${row.id} registered in this reference screen only.`);
    setFormOpen(false);
    setSupplier(""); setPo("none"); setVehicle(""); setDriver(""); setMobile(""); setChallan("");
  };

  const advance = (row: GateRow) => {
    const nextStatus: GateStatus = row.status === "Expected" ? "In yard" : row.status === "In yard" ? "Received" : row.status === "Received" ? "Exited" : "Exited";
    setRows((current) => current.map((item) => item.id === row.id ? { ...item, status: nextStatus, time: nextStatus === "In yard" ? "Now" : item.time } : item));
    setMessage(`${row.id} marked ${nextStatus.toLowerCase()} locally.`);
  };

  const expectedCount = rows.filter((row) => row.status === "Expected").length;
  const yardCount = rows.filter((row) => row.status === "In yard").length;
  const receivedCount = rows.filter((row) => row.status === "Received").length;

  return (
    <AppShell breadcrumb={["Operations", "Procurement", "Receive & inward", "Gate entry"]}>
      <div className="space-y-5">
        <ProcurementWorkspace active="gate-in" />
        <PageHeader
          eyebrow="Procurement · Receive & inward"
          title="Gate entry"
          subtitle="Register arriving supplier vehicles and track their hand-off to goods receipt. Sample entries are for reference only."
          actions={<Button onClick={() => { setMessage(""); setFormOpen(true); }}><Plus /> Register arrival</Button>}
        />
        <WorkflowNotice>Gate movements are prototype-only. These updates do not contact security, suppliers, or the production system.</WorkflowNotice>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <KpiCard label="Expected" value={String(expectedCount)} note="Vehicles due" />
          <KpiCard label="In yard" value={String(yardCount)} note="Waiting at receiving" />
          <KpiCard label="Received" value={String(receivedCount)} note="Handed to inward" />
          <KpiCard label="Total entries" value={String(rows.length)} note="Today and recent" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["All", "Expected", "In yard", "Received", "Exited"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)} className={cn("min-h-8 rounded-sm border px-3 text-xs font-medium", statusFilter === value ? "border-primary bg-accent text-primary" : "border-border bg-surface text-muted-foreground hover:text-foreground")}>{value}</button>
          ))}
          <label className="ml-auto flex h-9 min-w-[220px] flex-1 items-center gap-2 rounded-sm border border-border bg-surface px-3 sm:max-w-sm">
            <Search className="size-4 text-muted-foreground" />
            <input aria-label="Search gate entries" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground" placeholder="Search vehicle, supplier, PO…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>

        {message && <p role="status" className="rounded-sm border border-info/20 bg-info-soft px-3 py-2 text-sm">{message}</p>}
        <Panel className="overflow-hidden" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse">
              <thead><tr><Th>Gate pass</Th><Th>Arrival</Th><Th>Supplier / PO</Th><Th>Vehicle</Th><Th>Driver</Th><Th>Challan</Th><Th>Status</Th><Th className="text-right">Action</Th></tr></thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-sunken">
                    <Td className="num font-semibold">{row.id}</Td><Td className="num">{row.time}</Td>
                    <Td><span className="block font-medium">{row.supplier}</span><span className="num text-[11px] text-muted-foreground">{row.po}</span></Td>
                    <Td className="num">{row.vehicle}</Td><Td>{row.driver}</Td><Td className="num">{row.challan}</Td><Td><Pill tone={statusTone(row.status)}>{row.status}</Pill></Td>
                    <Td className="text-right">{row.status !== "Exited" && <Button size="sm" variant={row.status === "Expected" ? "outline" : "default"} onClick={() => advance(row)}>{row.status === "Expected" ? "Mark gate-in" : row.status === "In yard" ? "Mark received" : "Mark gate-out"}</Button>}</Td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><Td colSpan={8} className="py-10 text-center text-muted-foreground">No gate entries match this search.</Td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground"><span>{filtered.length} sample gate entries shown</span><Link to="/procurement/grn" className="inline-flex items-center gap-1 font-semibold text-primary">Open goods receipt <ArrowRight className="size-3" /></Link></div>
        </Panel>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-24px)] max-w-2xl overflow-y-auto">
          <div className="space-y-1 pr-8"><DialogTitle className="flex items-center gap-2"><Truck className="size-4 text-primary" /> Register supplier arrival</DialogTitle><DialogDescription>Enter the vehicle and delivery details available at the gate.</DialogDescription></div>
          <form className="space-y-4" onSubmit={submitArrival}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Supplier"><input aria-label="Supplier" className={inputClass} list="gate-suppliers" placeholder="Search supplier" value={supplier} onChange={(event) => setSupplier(event.target.value)} /><datalist id="gate-suppliers">{suppliers.map((name) => <option key={name} value={name} />)}</datalist></Field>
              <SelectField label="Purchase order" value={po} onValueChange={setPo} placeholder="Choose PO" options={[{ value: "none", label: "No linked PO" }, ...orders.map((value) => ({ value, label: value }))]} />
              <Field label="Vehicle number"><input aria-label="Vehicle number" className={inputClass} placeholder="e.g. GJ 05 AB 1234" value={vehicle} onChange={(event) => setVehicle(event.target.value)} /></Field>
              <Field label="Expected / arrival time"><input aria-label="Expected or arrival time" className={inputClass} type="datetime-local" value={expectedAt} onChange={(event) => setExpectedAt(event.target.value)} /></Field>
              <Field label="Driver name"><input aria-label="Driver name" className={inputClass} placeholder="Driver's full name" value={driver} onChange={(event) => setDriver(event.target.value)} /></Field>
              <Field label="Driver phone"><input aria-label="Driver phone" className={inputClass} type="tel" placeholder="Optional" value={mobile} onChange={(event) => setMobile(event.target.value)} /></Field>
              <Field label="Challan / delivery note"><input aria-label="Challan or delivery note" className={inputClass} placeholder="Supplier challan no." value={challan} onChange={(event) => setChallan(event.target.value)} /></Field>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3"><Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button><Button type="submit">Register gate-in</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}