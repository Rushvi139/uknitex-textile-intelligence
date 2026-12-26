import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardCheck, PackageCheck, Plus, Search, Truck } from "lucide-react";
import { AppShell } from "@/components/erp/AppShell";
import { ProcurementWorkspace } from "@/components/erp/ProcurementWorkspace";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { KpiCard, PageHeader, Panel, Pill, Td, Th } from "@/components/erp/primitives";
import { qcCases } from "@/lib/erp-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/procurement/grn/")({
  head: () => ({ meta: [{ title: "Goods Receipt (GRN) — UKNITEX Procurement" }] }),
  component: GoodsReceipt,
});

type Stage = "Booked In" | "In QC" | "Stocking In" | "Done";
type ReceiptRow = {
  id: string;
  qcId: string;
  supplier: string;
  po: string;
  quality: string;
  shade: string;
  rolls: number;
  weight: string;
  status: Stage;
  received: string;
  next: string;
};

const stageFor = (status: string): Stage => {
  if (status === "Awaiting QC") return "Booked In";
  if (status === "Passed") return "Stocking In";
  if (status === "Rejected") return "Done";
  return "In QC";
};

const seedRows: ReceiptRow[] = qcCases.map((item) => ({
  id: item.id,
  qcId: item.qcId,
  supplier: item.supplier,
  po: item.po,
  quality: item.quality,
  shade: item.shade,
  rolls: item.rolls,
  weight: item.weight,
  status: stageFor(item.status),
  received: item.received,
  next: item.next,
}));

const stageOptions = ["All stages", "Booked In", "In QC", "Stocking In", "Done"] as const;

function GoodsReceipt() {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<(typeof stageOptions)[number]>("All stages");
  const [selected, setSelected] = useState<ReceiptRow | null>(null);

  const rows = useMemo(() => seedRows.filter((row) => {
    const text = `${row.id} ${row.qcId} ${row.supplier} ${row.po} ${row.quality} ${row.shade}`.toLowerCase();
    return (stage === "All stages" || row.status === stage) && text.includes(query.trim().toLowerCase());
  }), [query, stage]);

  const totalRolls = seedRows.reduce((total, row) => total + row.rolls, 0);
  const totalKg = seedRows.reduce((total, row) => total + (Number.parseFloat(row.weight.replaceAll(",", "")) || 0), 0);
  const qcCount = seedRows.filter((row) => row.status === "In QC").length;
  const bookedCount = seedRows.filter((row) => row.status === "Booked In").length;

  return (
    <AppShell breadcrumb={["Operations", "Procurement", "Goods receipt (GRN)"]}>
      <div className="space-y-5">
        <ProcurementWorkspace active="grn" />
        <PageHeader
          eyebrow="Procurement · Receive & inward"
          title="Goods receipt"
          subtitle={`${totalRolls.toLocaleString("en-IN")} rolls · ${totalKg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg in the sample receipt register.`}
          actions={
            <Button asChild>
              <Link to="/procurement/grn/new"><Plus /> Book goods in</Link>
            </Button>
          }
        />

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <KpiCard label="Open receipts" value={String(seedRows.length)} note="Sample register" />
          <KpiCard label="Booked in" value={String(bookedCount)} note="Awaiting QC" />
          <KpiCard label="In QC" value={String(qcCount)} note="Needs a decision" />
          <KpiCard label="Total rolls" value={totalRolls.toLocaleString("en-IN")} note={`${totalKg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg counted`} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stageOptions.map((option) => {
            const count = option === "All stages" ? seedRows.length : seedRows.filter((row) => row.status === option).length;
            const active = option === stage;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setStage(option)}
                aria-pressed={active}
                className={cn("inline-flex min-h-8 items-center gap-2 rounded-sm border px-3 text-xs font-medium", active ? "border-primary bg-accent text-primary" : "border-border bg-surface text-muted-foreground hover:text-foreground")}
              >
                {option}<span className="num">{count}</span>
              </button>
            );
          })}
          <label className="ml-auto flex h-9 min-w-[220px] flex-1 items-center gap-2 rounded-sm border border-border bg-surface px-3 sm:max-w-sm">
            <Search className="size-4 text-muted-foreground" />
            <input aria-label="Search goods receipts" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden placeholder:text-muted-foreground" placeholder="Search GRN, PO, supplier…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>

        <Panel className="overflow-hidden" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse">
              <thead><tr><Th>Order / GRN</Th><Th>Supplier</Th><Th>Quality / shade</Th><Th className="text-right">Received</Th><Th>Stage</Th><Th>Next step</Th><Th>Follow-up</Th><Th className="text-right">Action</Th></tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-sunken">
                    <Td><span className="block font-semibold">{row.id}</span><span className="num text-[11px] text-muted-foreground">{row.qcId}</span></Td>
                    <Td><span className="block font-medium">{row.supplier}</span><span className="num text-[11px] text-muted-foreground">{row.po}</span></Td>
                    <Td><span className="block">{row.quality}</span><span className="text-[11px] text-muted-foreground">{row.shade}</span></Td>
                    <Td className="num text-right">{row.rolls} rolls · {row.weight}</Td>
                    <Td><Pill tone={row.status === "Done" ? "success" : row.status === "In QC" ? "warn" : "info"}>{row.status}</Pill></Td>
                    <Td className="text-muted-foreground">{row.next}</Td>
                    <Td className="num">{row.received}</Td>
                    <Td className="text-right"><Button size="sm" variant="outline" onClick={() => setSelected(row)}>View details</Button></Td>
                  </tr>
                ))}
                {rows.length === 0 && <tr><Td colSpan={8} className="py-10 text-center text-muted-foreground">No goods receipts match this search.</Td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            <span>Showing <span className="num font-semibold text-foreground">{rows.length}</span> sample receipt records</span>
            <span>Receipt entries here are demonstrations only.</span>
          </div>
        </Panel>

        <div className="grid gap-3 md:grid-cols-2">
          <Link to="/procurement/gate-in" className="group flex items-center justify-between gap-3 rounded-sm border border-border bg-surface px-4 py-3 hover:border-primary/40">
            <span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-sm bg-surface-sunken"><Truck className="size-4" /></span><span><span className="block text-sm font-semibold">Gate entry register</span><span className="block text-xs text-muted-foreground">Log incoming supplier vehicles before receipt</span></span></span><ArrowRight className="size-4 text-muted-foreground group-hover:text-primary" />
          </Link>
          <Link to="/quality" className="group flex items-center justify-between gap-3 rounded-sm border border-border bg-surface px-4 py-3 hover:border-primary/40">
            <span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-sm bg-surface-sunken"><ClipboardCheck className="size-4" /></span><span><span className="block text-sm font-semibold">Quality check</span><span className="block text-xs text-muted-foreground">Continue inspection and decision work</span></span></span><ArrowRight className="size-4 text-muted-foreground group-hover:text-primary" />
          </Link>
        </div>
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-24px)] max-w-2xl overflow-y-auto">
          {selected && <>
            <div className="space-y-1 pr-8">
              <DialogTitle>{selected.id}</DialogTitle>
              <DialogDescription>{selected.supplier} · {selected.received} · {selected.status}</DialogDescription>
            </div>
            <div className="grid gap-4 border-y border-border py-4 sm:grid-cols-3">
              <div><p className="label-caps">Against order</p><p className="mt-1 text-sm font-medium">{selected.po}</p></div>
              <div><p className="label-caps">Supplier invoice</p><p className="mt-1 text-sm font-medium">—</p></div>
              <div><p className="label-caps">Counted</p><p className="num mt-1 text-sm font-semibold">{selected.rolls} rolls · {selected.weight}</p></div>
              <div><p className="label-caps">Quality / shade</p><p className="mt-1 text-sm font-medium">{selected.quality} · {selected.shade}</p></div>
              <div><p className="label-caps">Next action</p><p className="mt-1 text-sm font-medium">{selected.next}</p></div>
              <div><p className="label-caps">Status</p><p className="mt-1"><Pill tone={selected.status === "Done" ? "success" : "warn"}>{selected.status}</Pill></p></div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
              <Button asChild><Link to="/quality">Open quality queue <ArrowRight /></Link></Button>
            </div>
          </>}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}