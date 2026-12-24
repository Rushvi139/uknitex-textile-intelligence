import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/erp/AppShell";
import { Field, inputClass, ProcurementWorkspace, SelectField, WorkflowNotice } from "@/components/erp/ProcurementWorkspace";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, Td, Th } from "@/components/erp/primitives";
import { qcCases } from "@/lib/erp-data";

export const Route = createFileRoute("/procurement/grn/new")({
  head: () => ({ meta: [{ title: "Book Goods Receipt — UKNITEX Procurement" }] }),
  component: NewGoodsReceipt,
});

type RollLine = { id: number; quality: string; shade: string; lot: string; weight: number; millRoll: string; rollNo: string; rate: number };

const qualities = Array.from(new Set(qcCases.map((row) => row.quality)));
const suppliers = Array.from(new Set(qcCases.map((row) => row.supplier))).sort();
const linkedOrders = Array.from(new Set(qcCases.map((row) => row.po).filter((value) => value !== "—")));

function NewGoodsReceipt() {
  const [grnDate, setGrnDate] = useState("2026-12-24");
  const [godown, setGodown] = useState("Monali");
  const [supplier, setSupplier] = useState("");
  const [linkedPo, setLinkedPo] = useState("none");
  const [invoice, setInvoice] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("2026-12-24");
  const [lrNo, setLrNo] = useState("");
  const [quality, setQuality] = useState("");
  const [shade, setShade] = useState("");
  const [lot, setLot] = useState("");
  const [rollCount, setRollCount] = useState("");
  const [kgPerRoll, setKgPerRoll] = useState("");
  const [millStart, setMillStart] = useState("1");
  const [rollStart, setRollStart] = useState("113906");
  const [rate, setRate] = useState("");
  const [lines, setLines] = useState<RollLine[]>([]);
  const [nextId, setNextId] = useState(1);
  const [message, setMessage] = useState("");

  const totalKg = useMemo(() => lines.reduce((sum, line) => sum + line.weight, 0), [lines]);

  const addRolls = () => {
    const count = Number(rollCount);
    const eachWeight = Number(kgPerRoll);
    if (!quality || !shade.trim() || !Number.isInteger(count) || count < 1 || !Number.isFinite(eachWeight) || eachWeight <= 0) {
      setMessage("Choose a quality and shade, then enter a roll count and kg per roll.");
      return;
    }
    const additions = Array.from({ length: count }, (_, index) => ({
      id: nextId + index,
      quality,
      shade: shade.trim(),
      lot: lot.trim() || "—",
      weight: eachWeight,
      millRoll: String(Number(millStart) + index),
      rollNo: String(Number(rollStart) + index),
      rate: Number(rate) || 0,
    }));
    setLines((current) => [...current, ...additions]);
    setNextId((current) => current + additions.length);
    setRollCount("");
    setMessage(`${count} roll${count === 1 ? "" : "s"} added to this receipt.`);
  };

  const addOneRoll = () => {
    setLines((current) => [...current, { id: nextId, quality: quality || "Quality not selected", shade: shade || "Shade not selected", lot: lot || "—", weight: Number(kgPerRoll) || 0, millRoll: String(Number(millStart)), rollNo: String(Number(rollStart)), rate: Number(rate) || 0 }]);
    setNextId((current) => current + 1);
    setMessage("One roll added. Fill in the missing details if needed.");
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lines.length === 0) {
      setMessage("Add at least one roll before receiving goods.");
      return;
    }
    setMessage(`GRN-2026-0006 received locally: ${lines.length} rolls · ${totalKg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg. This reference does not save to production.`);
  };

  return (
    <AppShell breadcrumb={["Operations", "Procurement", "Goods receipt", "Book goods in"]}>
      <div className="space-y-5">
        <ProcurementWorkspace active="grn" />
        <PageHeader
          eyebrow="Goods receipt · Receive & inward"
          title="Book goods in"
          subtitle="Create a receipt against a purchase order or record a direct delivery. Add roll details before confirming."
          actions={<Button asChild variant="outline"><Link to="/procurement/grn"><ArrowLeft /> Goods receipt list</Link></Button>}
        />
        <WorkflowNotice>Reference-only receiving screen. Confirmations are local to this page and never write to the external staging database.</WorkflowNotice>

        <form className="space-y-4" onSubmit={submit}>
          <Panel title="Receipt details" subtitle="Supplier documents and the godown receiving the fabric">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Field label="GRN date"><input aria-label="GRN date" className={inputClass} type="date" value={grnDate} onChange={(event) => setGrnDate(event.target.value)} /></Field>
              <SelectField label="Godown" value={godown} onValueChange={setGodown} placeholder="Choose godown" options={["Monali", "Surat Central", "Ahmedabad Warehouse"].map((value) => ({ value, label: value }))} />
              <Field label="Supplier (optional)"><input aria-label="Supplier" className={inputClass} list="receipt-suppliers" placeholder="Search or add supplier" value={supplier} onChange={(event) => setSupplier(event.target.value)} /><datalist id="receipt-suppliers">{suppliers.map((name) => <option key={name} value={name} />)}</datalist></Field>
              <SelectField label="Purchase order" value={linkedPo} onValueChange={setLinkedPo} placeholder="Choose PO" options={[{ value: "none", label: "Direct GRN · no PO" }, ...linkedOrders.map((value) => ({ value, label: value }))]} />
              <Field label="Invoice no."><input aria-label="Invoice no." className={inputClass} placeholder="Supplier bill / invoice no." value={invoice} onChange={(event) => setInvoice(event.target.value)} /></Field>
              <Field label="Invoice date"><input aria-label="Invoice date" className={inputClass} type="date" value={invoiceDate} onChange={(event) => setInvoiceDate(event.target.value)} /></Field>
              <Field label="LR no."><input aria-label="LR no." className={inputClass} placeholder="Transport receipt number" value={lrNo} onChange={(event) => setLrNo(event.target.value)} /></Field>
              <Field label="Accessory / rib %"><input aria-label="Accessory / rib percent" className={inputClass} type="number" min="0" step="0.1" placeholder="Optional" /></Field>
            </div>
          </Panel>

          <Panel title="Quick fill multiple rolls" subtitle="Enter shared roll details once, then add all rolls together">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-8">
              <SelectField label="Quality" value={quality} onValueChange={setQuality} placeholder="Choose quality" options={qualities.map((value) => ({ value, label: value }))} />
              <Field label="Shade"><input aria-label="Shade" className={inputClass} placeholder="Shade / colour" value={shade} onChange={(event) => setShade(event.target.value)} /></Field>
              <Field label="Lot no."><input aria-label="Lot no." className={inputClass} placeholder="Lot" value={lot} onChange={(event) => setLot(event.target.value)} /></Field>
              <Field label="Roll count"><input aria-label="Roll count" className={inputClass} type="number" min="1" step="1" placeholder="e.g. 22" value={rollCount} onChange={(event) => setRollCount(event.target.value)} /></Field>
              <Field label="Kg / roll"><input aria-label="Kg per roll" className={inputClass} type="number" min="0.01" step="0.01" placeholder="kg" value={kgPerRoll} onChange={(event) => setKgPerRoll(event.target.value)} /></Field>
              <Field label="Mill roll # start"><input aria-label="Mill roll number start" className={inputClass} type="number" min="1" value={millStart} onChange={(event) => setMillStart(event.target.value)} /></Field>
              <Field label="Roll no. start"><input aria-label="Roll number start" className={inputClass} type="number" min="1" value={rollStart} onChange={(event) => setRollStart(event.target.value)} /></Field>
              <Field label="Rate ₹ / kg"><input aria-label="Rate per kg" className={inputClass} type="number" min="0" step="0.01" placeholder="₹ / kg" value={rate} onChange={(event) => setRate(event.target.value)} /></Field>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">Roll numbers are generated from the start number you enter.</p>
              <Button type="button" onClick={addRolls}><Plus /> Add rolls</Button>
            </div>
          </Panel>

          <Panel
            title={`Rolls (${lines.length}) · ${totalKg.toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg`}
            action={<Button type="button" variant="outline" size="sm" onClick={addOneRoll}>+ Add roll manually</Button>}
            className="overflow-hidden"
            bodyClassName="p-0"
          >
            {lines.length === 0 ? (
              <div className="grid min-h-32 place-items-center px-4 text-center text-sm text-muted-foreground">Use Quick fill above or add a roll manually.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse">
                  <thead><tr><Th>Roll no.</Th><Th>Quality</Th><Th>Shade</Th><Th>Lot</Th><Th className="text-right">Weight</Th><Th>Mill roll</Th><Th className="text-right">Rate</Th><Th /></tr></thead>
                  <tbody>{lines.map((line) => <tr key={line.id}>
                    <Td className="num font-semibold">{line.rollNo}</Td><Td>{line.quality}</Td><Td>{line.shade}</Td><Td>{line.lot}</Td><Td className="num text-right">{line.weight.toLocaleString("en-IN")} kg</Td><Td className="num">{line.millRoll}</Td><Td className="num text-right">{line.rate ? `₹${line.rate.toLocaleString("en-IN")}` : "—"}</Td>
                    <Td><button type="button" aria-label={`Remove roll ${line.rollNo}`} className="grid size-7 place-items-center rounded-sm text-muted-foreground hover:bg-danger-soft hover:text-danger" onClick={() => setLines((current) => current.filter((entry) => entry.id !== line.id))}><Trash2 className="size-3.5" /></button></Td>
                  </tr>)}</tbody>
                </table>
              </div>
            )}
          </Panel>

          {message && <p role="status" className="rounded-sm border border-info/20 bg-info-soft px-3 py-2 text-sm">{message}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild type="button" variant="outline"><Link to="/procurement/grn">Cancel</Link></Button>
            <Button type="button" variant="outline" onClick={() => setMessage("Draft kept for this page session only; nothing was saved to production.")}>Save as draft</Button>
            <Button type="submit" disabled={lines.length === 0}>Receive {lines.length} {lines.length === 1 ? "roll" : "rolls"}</Button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}