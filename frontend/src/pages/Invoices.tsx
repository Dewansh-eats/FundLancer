import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Download, FileDown, Edit, Trash2, FileUp } from "lucide-react";

type Invoice = {
  invoice_id: number;
  user_id: number;
  project_id?: number | null;
  invoice_number: string;
  client_name: string;
  line_items: Array<{ description: string; quantity: number; rate: number; amount?: number }>;
  total_amount: number | string;
  currency: string;
  issue_date: string;
  due_date: string;
  status: "draft" | "sent" | "paid" | "overdue";
  paid_date?: string | null;
  created_at: string;
  updated_at: string;
};

type ProjectOpt = { id: number; name: string };

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export default function Invoices() {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Invoice["status"]>("all");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [isPdfEditorOpen, setIsPdfEditorOpen] = useState(false);
  const [pdfEditing, setPdfEditing] = useState<Invoice | null>(null);

  const projectMap = useMemo(() => {
    const m = new Map<number, string>();
    projects.forEach((p) => m.set(p.id, p.name));
    return m;
  }, [projects]);

  const filtered = useMemo(() => {
    return invoices.filter((inv) => {
      const text = `${inv.invoice_number} ${inv.client_name}`.toLowerCase();
      const okText = text.includes(search.toLowerCase());
      const okStatus = statusFilter === "all" || inv.status === statusFilter;
      return okText && okStatus;
    });
  }, [invoices, search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/invoices");
        const list: Invoice[] = (res.data ?? []).map((i: any) => ({
          ...i,
          line_items: Array.isArray(i.line_items) ? i.line_items : [],
        }));
        if (!cancelled) setInvoices(list);
      } catch (e: any) {
        setError(e?.message || "Failed to load invoices");
      } finally {
        if (!cancelled) setLoading(false);
      }
      try {
        const rp = await api.get(`/projects/`);
        const data = rp.data ?? [];
        const opts = (Array.isArray(data) ? data : []).map((p: any) => ({ id: p.id, name: p.name })) as ProjectOpt[];
        if (!cancelled) setProjects(opts);
      } catch {}
    };
    run();
    return () => {
      cancelled = true;
    };
  }, []);

  function openCreate() {
    setEditing(null);
    setIsDialogOpen(true);
  }
  function openEdit(inv: Invoice) {
    setEditing(inv);
    setIsDialogOpen(true);
  }
  function openPdfEditor(inv: Invoice) {
    setPdfEditing(inv);
    setIsPdfEditorOpen(true);
  }

  async function handleDelete(id: number) {
    try {
      await api.delete(`/invoices/${id}`);
      setInvoices((prev) => prev.filter((i) => i.invoice_id !== id));
      toast({ title: "Invoice deleted" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Delete failed", description: e?.message ?? "" });
    }
  }

  function exportCSV(inv?: Invoice) {
    if (inv) {
      const items = Array.isArray(inv.line_items) ? inv.line_items : [];
      const rows = [
        ["Invoice", inv.invoice_number],
        ["Client", inv.client_name],
        ["Project", inv.project_id ? (projectMap.get(inv.project_id) ?? String(inv.project_id)) : ""],
        ["Status", inv.status],
        ["Currency", 'INR'],
        ["Issue Date", new Date(inv.issue_date).toISOString()],
        ["Due Date", new Date(inv.due_date).toISOString()],
        [],
        ["Description", "Quantity", "Rate", "Amount"],
        ...items.map((li) => [li.description, String(li.quantity), String(li.rate), String(li.amount ?? li.quantity * li.rate)]),
        [],
        ["Total", "", "", String(inv.total_amount)],
      ];
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `invoice-${inv.invoice_number}.csv`);
    } else {
      const header = ["invoice_number", "client_name", "project", "status", "currency", "total_amount", "issue_date", "due_date"];
      const rows = invoices.map((i) => [
        i.invoice_number,
        i.client_name,
        i.project_id ? (projectMap.get(i.project_id) ?? String(i.project_id)) : "",
        i.status,
        'INR',
        String(i.total_amount),
        i.issue_date,
        i.due_date,
      ]);
      const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
      downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `invoices.csv`);
    }
  }

  function exportPDF(
    inv: Invoice,
    opts?: { from?: { name?: string; address1?: string; address2?: string }; notes?: string }
  ) {
    const projectName = inv.project_id ? (projectMap.get(inv.project_id) ?? `#${inv.project_id}`) : "—";
    const safeItems = Array.isArray(inv.line_items) ? inv.line_items : [];
    const items = safeItems
      .map(
        (li, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(li.description)}</td>
        <td style="text-align:right">${li.quantity}</td>
        <td style="text-align:right">${formatMoney(li.rate, 'INR')}</td>
        <td style="text-align:right">${formatMoney(li.amount ?? li.quantity * li.rate, 'INR')}</td>
      </tr>`
      )
      .join("");

    const fromName = opts?.from?.name || 'Your Company Name';
    const fromAddr1 = opts?.from?.address1 || 'Address line 1';
    const fromAddr2 = opts?.from?.address2 || 'Address line 2';
    const notes = (opts?.notes ?? 'Thank you for your business.');

    const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1"/>
    <title>Invoice ${escapeHtml(inv.invoice_number)}</title>
    <style>
      :root{--muted:#666;--line:#e5e7eb}
      body{font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:32px;color:#111}
      h1{font-size:22px;margin:0}
      h2{font-size:14px;margin:0 0 4px}
      .muted{color:var(--muted)}
      .row{display:flex;gap:24px;align-items:flex-start;justify-content:space-between}
      .box{border:1px solid var(--line);padding:12px;border-radius:8px}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      .meta{margin-top:12px}
      table{border-collapse:collapse;width:100%;margin-top:16px}
      th,td{border:1px solid var(--line);padding:8px;font-size:12px}
      th{background:#f8fafc;text-align:left}
      .totals{margin-top:12px;text-align:right}
      .status{display:inline-block;padding:4px 8px;border-radius:999px;border:1px solid var(--line);font-size:12px;text-transform:capitalize}
      @media print { .no-print{ display:none } body{padding:0 24px} }
    </style>
  </head>
  <body>
    <div class="row">
      <div>
        <h1>Invoice ${escapeHtml(inv.invoice_number)}</h1>
        <div class="muted">Project: <strong>${escapeHtml(projectName)}</strong></div>
      </div>
      <div class="box">
        <div><strong>Status</strong>: <span class="status">${escapeHtml(inv.status)}</span></div>
        <div class="meta">Issue: ${new Date(inv.issue_date).toLocaleDateString()}</div>
        <div>Due: ${new Date(inv.due_date).toLocaleDateString()}</div>
      </div>
    </div>

    <div class="grid" style="margin-top:16px">
      <div class="box">
        <h2>From</h2>
        <div class="muted">${escapeHtml(fromName)}</div>
        <div class="muted">${escapeHtml(fromAddr1)}</div>
        <div class="muted">${escapeHtml(fromAddr2)}</div>
      </div>
      <div class="box">
        <h2>Bill To</h2>
        <div><strong>${escapeHtml(inv.client_name)}</strong></div>
        <div class="muted">Client address</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Description</th>
          <th style="text-align:right">Qty</th>
          <th style="text-align:right">Rate</th>
          <th style="text-align:right">Amount</th>
        </tr>
      </thead>
      <tbody>${items}</tbody>
    </table>
    <div class="totals"><strong>Total: ${formatMoney(Number(inv.total_amount), 'INR')}</strong></div>
    <div class="muted" style="margin-top:8px">Notes: ${escapeHtml(notes)}</div>
    <div class="no-print" style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end">
      <button onclick="window.print()">Print / Save as PDF</button>
      <button onclick="window.close()">Close</button>
    </div>
    <script>
      // Ensure print triggers after layout is flushed on various browsers
      window.addEventListener('load', function(){
        setTimeout(function(){
          try { window.focus(); } catch(e) {}
          try { window.print(); } catch(e) {}
        }, 300);
      });
    </script>
  </body>
</html>`;

    // Use a Blob URL to avoid document.write issues causing blank pages
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const w = window.open(url, "_blank", "noopener,noreferrer,width=950,height=1100");
    // As a fallback, if pop-up blocked or URL load fails, attempt inline write
    if (!w) {
      const alt = window.open("", "_blank", "noopener,noreferrer,width=950,height=1100");
      if (alt && alt.document) {
        alt.document.open();
        alt.document.write(html);
        alt.document.close();
      }
      URL.revokeObjectURL(url);
      return;
    }
    // Cleanup the blob URL when the child window unloads/closes
    const revoke = () => URL.revokeObjectURL(url);
    try {
      w.addEventListener("beforeunload", revoke);
    } catch {}
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function formatMoney(n: number | string, currency: string) {
    const num = typeof n === "string" ? Number(n) : n;
    try { return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(num); }
    catch { return `${currency} ${num.toFixed ? num.toFixed(2) : num}`; }
  }

  function escapeHtml(s: string) {
    return s.replace(/[&<>"]+/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c] as string));
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Invoices</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => exportCSV()} className="gap-2">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" /> New Invoice
          </Button>
        </div>
      </div>

      <div className="flex gap-3">
        <Input placeholder="Search by client or number" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="px-3 py-2 border rounded-md" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
          <option value="all">All</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {loading && <p>Loading...</p>}
      {error && <p className="text-destructive">{error}</p>}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Invoices List</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">Number</th>
                  <th className="py-2">Client</th>
                  <th className="py-2">Project</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Issue</th>
                  <th className="py-2">Due</th>
                  <th className="py-2 text-right">Total</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => (
                  <tr key={inv.invoice_id} className="border-b hover:bg-muted/50">
                    <td className="py-2 font-medium">{inv.invoice_number}</td>
                    <td className="py-2">{inv.client_name}</td>
                    <td className="py-2">{inv.project_id ? (projectMap.get(inv.project_id) ?? `#${inv.project_id}`) : "—"}</td>
                    <td className="py-2">
                      <Badge variant="outline" className="capitalize">{inv.status}</Badge>
                    </td>
                    <td className="py-2">{new Date(inv.issue_date).toLocaleDateString()}</td>
                    <td className="py-2">{new Date(inv.due_date).toLocaleDateString()}</td>
                    <td className="py-2 text-right">{formatMoney(inv.total_amount, 'INR')}</td>
                    <td className="py-2">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => exportPDF(inv)}>
                          <FileDown className="h-4 w-4" /> PDF
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => openPdfEditor(inv)}>
                          <FileDown className="h-4 w-4" /> Edit + PDF
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => exportCSV(inv)}>
                          <FileUp className="h-4 w-4" /> CSV
                        </Button>
                        <Button variant="outline" size="sm" className="gap-1" onClick={() => openEdit(inv)}>
                          <Edit className="h-4 w-4" /> Edit
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(inv.invoice_id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-muted-foreground">No invoices</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <InvoiceDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        projects={projects}
        invoice={editing}
        onSaved={(inv) => {
          setInvoices((prev) => {
            const idx = prev.findIndex((p) => p.invoice_id === inv.invoice_id);
            if (idx === -1) return [inv, ...prev];
            const copy = prev.slice();
            copy[idx] = inv;
            return copy;
          });
          setIsDialogOpen(false);
        }}
      />

      <InvoicePdfEditorDialog
        open={isPdfEditorOpen}
        onOpenChange={setIsPdfEditorOpen}
        invoice={pdfEditing}
        onSaved={(inv, opts, doExport) => {
          setInvoices((prev) => {
            const idx = prev.findIndex((p) => p.invoice_id === inv.invoice_id);
            const next = idx === -1 ? [inv, ...prev] : (() => { const c = prev.slice(); c[idx] = inv; return c; })();
            return next;
          });
          if (doExport) {
            setIsPdfEditorOpen(false);
            exportPDF(inv, opts);
          }
        }}
        onPreview={(inv, opts) => exportPDF(inv, opts)}
      />
    </div>
  );
}

function InvoiceDialog({ open, onOpenChange, invoice, projects, onSaved }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  invoice: Invoice | null;
  projects: ProjectOpt[];
  onSaved: (inv: Invoice) => void;
}) {
  const { toast } = useToast();
  const isEdit = !!invoice;

  const [invoice_number, setInvoiceNumber] = useState(invoice?.invoice_number ?? "");
  const [client_name, setClientName] = useState(invoice?.client_name ?? "");
  const [currency, setCurrency] = useState(invoice?.currency ?? "INR");
  const [status, setStatus] = useState<Invoice["status"]>(invoice?.status ?? "draft");
  const [issue_date, setIssueDate] = useState(invoice ? invoice.issue_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
  const [due_date, setDueDate] = useState(invoice ? invoice.due_date.slice(0, 10) : new Date(Date.now() + 7*86400000).toISOString().slice(0, 10));
  const [project_id, setProjectId] = useState<number | "" | null>(invoice?.project_id ?? "");
  const [line_items, setLineItems] = useState<Array<{ description: string; quantity: number; rate: number }>>(
    invoice?.line_items?.map((li: any) => ({ description: li.description, quantity: Number(li.quantity), rate: Number(li.rate) })) ??
    [{ description: "", quantity: 1, rate: 0 }]
  );

  useEffect(() => {
    if (!open) return;
    // reset when invoice changes
    setInvoiceNumber(invoice?.invoice_number ?? "");
    setClientName(invoice?.client_name ?? "");
    setCurrency(invoice?.currency ?? "INR");
    setStatus((invoice?.status as any) ?? "draft");
    setIssueDate(invoice ? invoice.issue_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setDueDate(invoice ? invoice.due_date.slice(0, 10) : new Date(Date.now() + 7*86400000).toISOString().slice(0, 10));
    setProjectId(invoice?.project_id ?? "");
    setLineItems(
      invoice?.line_items?.map((li: any) => ({ description: li.description, quantity: Number(li.quantity), rate: Number(li.rate) })) ??
      [{ description: "", quantity: 1, rate: 0 }]
    );
  }, [invoice, open]);

  const total_amount = useMemo(() => line_items.reduce((sum, li) => sum + (Number(li.quantity) * Number(li.rate)), 0), [line_items]);

  function setItem(idx: number, patch: Partial<{ description: string; quantity: number; rate: number }>) {
    setLineItems((prev) => prev.map((li, i) => (i === idx ? { ...li, ...patch } : li)));
  }

  async function save() {
    const payload = {
      invoice_number,
      client_name,
      line_items,
      total_amount,
      currency,
      issue_date: new Date(issue_date).toISOString(),
      due_date: new Date(due_date).toISOString(),
      status,
      project_id: project_id === "" ? null : project_id,
    } as any;

    try {
      const res = isEdit ? await api.patch(`/invoices/${invoice!.invoice_id}`, payload) : await api.post(`/invoices`, payload);
      onSaved(res.data as Invoice);
      toast({ title: isEdit ? "Invoice updated" : "Invoice created" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Save failed", description: e?.message ?? "" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Invoice" : "New Invoice"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm">Invoice Number</label>
            <Input value={invoice_number} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="INV-0001" />
          </div>
          <div>
            <label className="text-sm">Client Name</label>
            <Input value={client_name} onChange={(e) => setClientName(e.target.value)} placeholder="ACME Inc." />
          </div>
          <div>
            <label className="text-sm">Currency</label>
            <Input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} placeholder="INR" disabled />
          </div>
          <div>
            <label className="text-sm">Status</label>
            <select className="w-full p-2 border rounded-md" value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Issue Date</label>
            <Input type="date" value={issue_date} onChange={(e) => setIssueDate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Due Date</label>
            <Input type="date" value={due_date} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className="text-sm">Project (optional)</label>
            <select className="w-full p-2 border rounded-md" value={project_id ?? ""} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : "") }>
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2 mt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Line Items</h3>
            <Button size="sm" variant="outline" onClick={() => setLineItems((prev) => [...prev, { description: "", quantity: 1, rate: 0 }])}>
              Add Item
            </Button>
          </div>
          <div className="space-y-2">
            {line_items.map((li, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <Input className="col-span-6" placeholder="Description" value={li.description} onChange={(e) => setItem(idx, { description: e.target.value })} />
                <Input className="col-span-2" type="number" min={0} step="1" value={li.quantity} onChange={(e) => setItem(idx, { quantity: Number(e.target.value) })} />
                <Input className="col-span-2" type="number" min={0} step="0.01" value={li.rate} onChange={(e) => setItem(idx, { rate: Number(e.target.value) })} />
                <div className="col-span-2 text-right text-sm">
                  {(li.quantity * li.rate).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
          <div className="text-right text-sm font-semibold">Total: {total_amount.toFixed(2)} INR</div>
        </div>

        <div className="flex gap-3 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">Cancel</Button>
          <Button onClick={save} className="flex-1">{isEdit ? "Save Changes" : "Create Invoice"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InvoicePdfEditorDialog({
  open,
  onOpenChange,
  invoice,
  onSaved,
  onPreview,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  invoice: Invoice | null;
  onSaved: (
    inv: Invoice,
    opts: { from?: { name?: string; address1?: string; address2?: string }; notes?: string },
    exportAfter?: boolean
  ) => void;
  onPreview: (inv: Invoice, opts: { from?: { name?: string; address1?: string; address2?: string }; notes?: string }) => void;
}) {
  const { toast } = useToast();
  const isEdit = !!invoice;

  const [invoice_number, setInvoiceNumber] = useState(invoice?.invoice_number ?? "");
  const [client_name, setClientName] = useState(invoice?.client_name ?? "");
  const [currency, setCurrency] = useState(invoice?.currency ?? "INR");
  const [status, setStatus] = useState<Invoice["status"]>(invoice?.status ?? "draft");
  const [issue_date, setIssueDate] = useState(invoice ? invoice.issue_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
  const [due_date, setDueDate] = useState(invoice ? invoice.due_date.slice(0, 10) : new Date(Date.now() + 7*86400000).toISOString().slice(0, 10));
  const [project_id] = useState<number | "" | null>(invoice?.project_id ?? "");
  const [line_items, setLineItems] = useState<Array<{ description: string; quantity: number; rate: number }>>(
    invoice?.line_items?.map((li: any) => ({ description: li.description, quantity: Number(li.quantity), rate: Number(li.rate) })) ??
    [{ description: "", quantity: 1, rate: 0 }]
  );
  const [fromName, setFromName] = useState<string>("Your Company Name");
  const [fromAddress1, setFromAddress1] = useState<string>("Address line 1");
  const [fromAddress2, setFromAddress2] = useState<string>("Address line 2");
  const [notes, setNotes] = useState<string>("Thank you for your business.");

  useEffect(() => {
    if (!open) return;
    setInvoiceNumber(invoice?.invoice_number ?? "");
    setClientName(invoice?.client_name ?? "");
    setCurrency(invoice?.currency ?? "INR");
    setStatus((invoice?.status as any) ?? "draft");
    setIssueDate(invoice ? invoice.issue_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
    setDueDate(invoice ? invoice.due_date.slice(0, 10) : new Date(Date.now() + 7*86400000).toISOString().slice(0, 10));
    setLineItems(
      invoice?.line_items?.map((li: any) => ({ description: li.description, quantity: Number(li.quantity), rate: Number(li.rate) })) ??
      [{ description: "", quantity: 1, rate: 0 }]
    );
  }, [invoice, open]);

  const total_amount = useMemo(() => line_items.reduce((s, li) => s + Number(li.quantity) * Number(li.rate), 0), [line_items]);

  function setItem(idx: number, patch: Partial<{ description: string; quantity: number; rate: number }>) {
    setLineItems((prev) => prev.map((li, i) => (i === idx ? { ...li, ...patch } : li)));
  }

  function preview() {
    const draft: Invoice = {
      invoice_id: invoice?.invoice_id ?? -1,
      user_id: invoice?.user_id ?? -1,
      project_id: project_id === "" ? null : (project_id as any),
      invoice_number,
      client_name,
      line_items,
      total_amount,
      currency,
      issue_date: new Date(issue_date).toISOString(),
      due_date: new Date(due_date).toISOString(),
      status,
      paid_date: invoice?.paid_date ?? null,
      created_at: invoice?.created_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    onPreview(draft, { from: { name: fromName, address1: fromAddress1, address2: fromAddress2 }, notes });
  }

  async function saveOnly(exportAfter = false) {
    if (!isEdit || !invoice) return;
    const payload: any = {
      invoice_number,
      client_name,
      line_items,
      total_amount,
      currency,
      issue_date: new Date(issue_date).toISOString(),
      due_date: new Date(due_date).toISOString(),
      status,
    };
    try {
      const res = await api.patch(`/invoices/${invoice.invoice_id}`, payload);
      const updated: Invoice = res.data;
      toast({ title: "Invoice updated" });
      onSaved(updated, { from: { name: fromName, address1: fromAddress1, address2: fromAddress2 }, notes }, exportAfter);
    } catch (e: any) {
      toast({ variant: "destructive", title: "Save failed", description: e?.message ?? "" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Edit & PDF</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm">Invoice Number</label>
            <Input value={invoice_number} onChange={(e) => setInvoiceNumber(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Client Name</label>
            <Input value={client_name} onChange={(e) => setClientName(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Currency</label>
            <Input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} disabled />
          </div>
          <div>
            <label className="text-sm">Status</label>
            <select className="w-full p-2 border rounded-md" value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Issue Date</label>
            <Input type="date" value={issue_date} onChange={(e) => setIssueDate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Due Date</label>
            <Input type="date" value={due_date} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>

        <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <div className="text-sm font-medium mb-2">From</div>
            <Input className="mb-2" placeholder="Company name" value={fromName} onChange={(e) => setFromName(e.target.value)} />
            <Input className="mb-2" placeholder="Address line 1" value={fromAddress1} onChange={(e) => setFromAddress1(e.target.value)} />
            <Input placeholder="Address line 2" value={fromAddress2} onChange={(e) => setFromAddress2(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium">Line Items</div>
              <Button size="sm" variant="outline" onClick={() => setLineItems((p) => [...p, { description: "", quantity: 1, rate: 0 }])}>Add Item</Button>
            </div>
            <div className="space-y-2 mt-2">
              {line_items.map((li, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <Input className="col-span-6" placeholder="Description" value={li.description} onChange={(e) => setItem(idx, { description: e.target.value })} />
                  <Input className="col-span-2" type="number" min={0} step="1" value={li.quantity} onChange={(e) => setItem(idx, { quantity: Number(e.target.value) })} />
                  <Input className="col-span-2" type="number" min={0} step="0.01" value={li.rate} onChange={(e) => setItem(idx, { rate: Number(e.target.value) })} />
                  <div className="col-span-2 text-right text-sm">{(li.quantity * li.rate).toFixed(2)}</div>
                </div>
              ))}
            </div>
            <div className="text-right text-sm font-semibold mt-2">Total: {total_amount.toFixed(2)} INR</div>
          </div>
        </div>

        <div className="pt-2">
          <label className="text-sm">Notes (appears under totals)</label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Thank you for your business." />
        </div>

        <div className="flex flex-wrap gap-2 pt-4 justify-end">
          <Button variant="outline" onClick={preview}>Preview PDF</Button>
          {isEdit && <Button variant="outline" onClick={() => saveOnly(false)}>Save Changes</Button>}
          {isEdit && <Button onClick={() => saveOnly(true)}>Save & Download PDF</Button>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
