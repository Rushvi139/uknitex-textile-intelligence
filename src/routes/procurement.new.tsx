import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Copy, Plus, Send, Trash2 } from "lucide-react";
import { AppShell } from "@/components/erp/AppShell";
import {
  Field,
  inputClass,
  ProcurementWorkspace,
  SelectField,
  WorkflowNotice,
} from "@/components/erp/ProcurementWorkspace";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, Th } from "@/components/erp/primitives";
import { inr, purchaseOrders } from "@/lib/erp-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/procurement/new")({
  head: () => ({
    meta: [
      { title: "New Purchase Order — UKNITEX Procurement" },
      { name: "description", content: "Create a textile purchase order in the UKNITEX procurement reference app." },
      { property: "og:title", content: "New Purchase Order — UKNITEX" },
      { property: "og:description", content: "Draft a supplier order with fabric lines, delivery details and live totals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewPurchaseOrder,
});

type Line = {
  id: number;
  quality: string;
  shade: string;
  qty: string;
  kgPerRoll: string;
  rate: string;
};

const suppliers = Array.from(new Set(purchaseOrders.map((order) => order.supplier))).sort();
const emptyLine = (id: number): Line => ({ id, quality: "", shade: "", qty: "", kgPerRoll: "25", rate: "" });
const lineFields: { key: Exclude<keyof Line, "id">; label: string; placeholder: string; type?: string }[] = [
  { key: "quality", label: "Quality", placeholder: "Quality name or code" },
  { key: "shade", label: "Shade", placeholder: "Colour / shade" },
  { key: "qty", label: "Quantity (kg)", placeholder: "e.g. 500", type: "number" },
  { key: "kgPerRoll", label: "Kg / roll", placeholder: "25", type: "number" },
  { key: "rate", label: "Rate (₹ / kg)", placeholder: "e.g. 250", type: "number" },
];

function NewPurchaseOrder() {
  const [supplier, setSupplier] = useState("");
  const [poDate, setPoDate] = useState("2026-12-23");
  const [dueDate, setDueDate] = useState("");
  const [promiseDate, setPromiseDate] = useState("");
  const [godown, setGodown] = useState("Monali");
  const [notes, setNotes] = useState("");
  const [mode, setMode] = useState<"Form" | "Table" | "Text / Paste">("Form");
  const [lines, setLines] = useState<Line[]>([emptyLine(1)]);
  const [nextId, setNextId] = useState(2);
  const [pasteText, setPasteText] = useState("");
  const [message, setMessage] = useState("");

  const totals = useMemo(() =>
    lines.reduce(
      (sum, line) => {
        const qty = Number(line.qty) || 0;
        const kgPerRoll = Number(line.kgPerRoll) || 0;
        const rate = Number(line.rate) || 0;
        return { qty: sum.qty + qty, rolls: sum.rolls + (kgPerRoll > 0 ? Math.ceil(qty / kgPerRoll) : 0), value: sum.value + qty * rate };
      },
      { qty: 0, rolls: 0, value: 0 },
    ), [lines]);

  const updateLine = (id: number, key: Exclude<keyof Line, "id">, value: string) => {
    setLines((current) => current.map((line) => (line.id === id ? { ...line, [key]: value } : line)));
    setMessage("");
  };

  const addLine = (line?: Line) => {
    setLines((current) => [...current, line ? { ...line, id: nextId } : emptyLine(nextId)]);
    setNextId((current) => current + 1);
    setMessage("");
  };

  const parsePaste = () => {
    const parsed: Line[] = pasteText
      .split(/\r?\n/)
      .map((row, index) => {
        const values = row.split(/\t|,/);
        return {
          id: nextId + index,
          quality: values[0]?.trim() ?? "",
          shade: values[1]?.trim() ?? "",
          qty: values[2]?.trim() ?? "",
          kgPerRoll: values[3]?.trim() || "25",
          rate: values[4]?.trim() ?? "",
        };
      })
      .filter((line) => line.quality.length > 0);
    if (parsed.length === 0) {
      setMessage("Add at least one row with a quality name before importing.");
      return;
    }
    setLines(parsed);
    setNextId((current) => current + parsed.length);
    setMode("Table");
    setMessage(`${parsed.length} line${parsed.length === 1 ? "" : "s"} added. Check quantities and rates before saving.`);
  };

  const finish = (action: "draft" | "approval") => {
    if (!supplier) {
      setMessage("Choose a supplier before saving this purchase order.");
      return;
    }
    if (action === "approval" && !lines.some((line) => line.quality.trim() && Number(line.qty) > 0 && Number(line.rate) > 0)) {
      setMessage("Add at least one complete quality, quantity and rate before sending for approval.");
      return;
    }
    setMessage(
      action === "draft"
        ? "Draft PO-2026-0154 saved in this reference screen only."
        : "PO-2026-0154 is marked ready for approval in this reference screen only.",
    );
  };

  return (
    <AppShell breadcrumb={["Operations", "Procurement", "Purchase orders", "New purchase order"]}>
      <div className="space-y-5">
        <ProcurementWorkspace active="new-po" />
        <PageHeader
          eyebrow="Procurement · Purchase orders"
          title="New purchase order"
          subtitle="Add a supplier, delivery dates and one or more fabric lines. Totals update as you enter quantities and rates."
          actions={
            <Link to="/procurement" className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border bg-surface px-3 text-sm font-medium hover:border-border-strong">
              <ArrowLeft className="size-3.5" /> Purchase orders
            </Link>
          }
        />

        <WorkflowNotice>
          Reference-only screen. Draft and approval actions show a local confirmation; they do not send or save a live purchase order.
        </WorkflowNotice>

        <Panel className="overflow-hidden" bodyClassName="space-y-5 p-4 md:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="label-caps">Order reference</p>
              <p className="num mt-1 text-base font-semibold">PO-2026-0154 <span className="font-sans text-xs font-normal text-muted-foreground">· auto-assigned</span></p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => finish("draft")}>Save as draft</Button>
              <Link to="/procurement" className="inline-flex h-9 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-surface-sunken">Cancel</Link>
              <Button type="button" onClick={() => finish("approval")}><Send /> Send for approval</Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <SelectField
              label="Supplier"
              value={supplier}
              onValueChange={(value) => { setSupplier(value); setMessage(""); }}
              placeholder="Choose supplier"
              options={suppliers.map((name) => ({ value: name, label: name }))}
            />
            <Field label="PO date"><input id="po-date" className={inputClass} type="date" value={poDate} onChange={(event) => setPoDate(event.target.value)} /></Field>
            <Field label="Due date"><input id="due-date" className={inputClass} type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} /></Field>
            <Field label="Supplier promises"><input id="promise-date" className={inputClass} type="date" value={promiseDate} onChange={(event) => setPromiseDate(event.target.value)} /></Field>
            <SelectField
              label="Inward godown"
              value={godown}
              onValueChange={setGodown}
              placeholder="Choose godown"
              options={["Monali", "Surat Central", "Ahmedabad Warehouse"].map((name) => ({ value: name, label: name }))}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-sm border border-border bg-surface-sunken p-1" role="tablist" aria-label="Purchase order line entry mode">
              {(["Form", "Table", "Text / Paste"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={mode === item}
                  onClick={() => setMode(item)}
                  className={cn("rounded-sm px-3 py-1.5 text-xs font-medium", mode === item ? "bg-surface text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}
                >
                  {item}
                </button>
              ))}
            </div>
            {mode !== "Text / Paste" && <Button type="button" variant="outline" size="sm" onClick={() => addLine()}><Plus /> Add another line</Button>}
          </div>

          {mode === "Form" && (
            <div className="space-y-3">
              {lines.map((line, index) => (
                <section key={line.id} className="rounded-sm border border-border bg-surface px-3.5 py-3.5 md:px-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="label-caps text-[10px]">Line {index + 1}</h2>
                    <div className="flex gap-1">
                      <Button type="button" variant="ghost" size="sm" aria-label={`Duplicate line ${index + 1}`} onClick={() => addLine(line)}><Copy /> Duplicate</Button>
                      <Button type="button" variant="ghost" size="sm" aria-label={`Remove line ${index + 1}`} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((entry) => entry.id !== line.id))}><Trash2 /> Remove</Button>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    {lineFields.map((field) => (
                      <Field key={field.key} label={field.label}>
                        <input
                          className={inputClass}
                          type={field.type ?? "text"}
                          min={field.type === "number" ? "0" : undefined}
                          step={field.key === "rate" || field.key === "kgPerRoll" ? "0.01" : "1"}
                          value={line[field.key]}
                          placeholder={field.placeholder}
                          aria-label={`Line ${index + 1} ${field.label}`}
                          onChange={(event) => updateLine(line.id, field.key, event.target.value)}
                        />
                      </Field>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
                    <span><span className="font-medium text-foreground">{Number(line.qty) > 0 ? Math.ceil(Number(line.qty) / (Number(line.kgPerRoll) || 1)) : 0}</span> rolls calculated</span>
                    <span>Line value <span className="num font-semibold text-foreground">{inr((Number(line.qty) || 0) * (Number(line.rate) || 0))}</span></span>
                  </div>
                </section>
              ))}
            </div>
          )}

          {mode === "Table" && (
            <Panel bodyClassName="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] border-collapse">
                  <thead><tr><Th>Quality</Th><Th>Shade</Th><Th className="text-right">Qty kg</Th><Th className="text-right">Kg / roll</Th><Th className="text-right">Rolls</Th><Th className="text-right">Rate</Th><Th className="text-right">Amount</Th><Th /></tr></thead>
                  <tbody>
                    {lines.map((line, index) => (
                      <tr key={line.id}>
                        {lineFields.map((field) => (
                          <td key={field.key} className="border-b border-border p-2">
                            <input className="reference-input h-9 rounded-sm text-xs" type={field.type ?? "text"} min={field.type === "number" ? "0" : undefined} value={line[field.key]} aria-label={`Line ${index + 1} ${field.label}`} placeholder={field.placeholder} onChange={(event) => updateLine(line.id, field.key, event.target.value)} />
                          </td>
                        ))}
                        <td className="num border-b border-border px-3 py-2 text-right text-xs">{Number(line.qty) > 0 ? Math.ceil(Number(line.qty) / (Number(line.kgPerRoll) || 1)) : 0}</td>
                        <td className="num border-b border-border px-3 py-2 text-right text-xs">{inr((Number(line.qty) || 0) * (Number(line.rate) || 0))}</td>
                        <td className="border-b border-border px-2 py-2"><Button type="button" variant="ghost" size="icon" aria-label={`Remove line ${index + 1}`} disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((entry) => entry.id !== line.id))}><Trash2 /></Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          {mode === "Text / Paste" && (
            <div className="space-y-3 rounded-sm border border-border bg-surface-sunken p-4">
              <div>
                <h2 className="text-sm font-semibold">Paste order lines</h2>
                <p className="mt-1 text-xs text-muted-foreground">One line per quality, in this order: quality, shade, quantity kg, kg per roll, rate per kg.</p>
              </div>
              <textarea className="reference-input min-h-36 rounded-sm bg-surface font-mono text-xs" aria-label="Paste order lines" value={pasteText} onChange={(event) => setPasteText(event.target.value)} placeholder={'Cotton Single Jersey,Optical White,500,25,120\nRayon Blend,Grey,300,25,210'} />
              <Button type="button" variant="outline" onClick={parsePaste}>Add pasted lines to table</Button>
            </div>
          )}

          <div className="grid gap-4 border-t border-border pt-4 lg:grid-cols-[1fr_auto] lg:items-start">
            <Field label="Terms / notes">
              <textarea className="reference-input min-h-20 rounded-sm bg-surface text-[13px]" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Delivery terms, quality conditions or notes for the supplier…" />
            </Field>
            <div className="grid grid-cols-2 gap-4 rounded-sm bg-surface-sunken px-4 py-3 sm:grid-cols-4 lg:min-w-[460px]">
              <Summary label="Lines" value={`${lines.length}`} />
              <Summary label="Total qty" value={`${totals.qty.toLocaleString("en-IN")} kg`} />
              <Summary label="Rolls" value={totals.rolls.toLocaleString("en-IN")} />
              <Summary label="Order value" value={inr(totals.value)} />
            </div>
          </div>
          {message && <p role="status" aria-live="polite" className="rounded-sm border border-success/25 bg-success-soft px-3 py-2 text-sm text-success">{message}</p>}
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => finish("draft")}>Save as draft</Button>
            <Button type="button" onClick={() => finish("approval")}><Send /> Send for approval</Button>
          </div>
        </Panel>
      </div>
    </AppShell>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return <div><p className="label-caps text-[9px]">{label}</p><p className="num mt-1 text-sm font-semibold">{value}</p></div>;
}