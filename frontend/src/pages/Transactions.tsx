import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Edit, Save, X, Plus } from "lucide-react";

type TxType = "revenue" | "expense";
export type Transaction = {
  transaction_id: number;
  type: TxType;
  amount: number | string;
  currency: string;
  description: string;
  transaction_date: string; // ISO
  category: string;
  project_id: number;
};

type Props = { projectId?: number };

export default function TransactionsPage({ projectId: projectIdProp }: Props) {
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const projectId = useMemo(() => {
    if (typeof projectIdProp === "number") return projectIdProp;
    const s = searchParams.get("project_id");
    return s ? Number(s) : NaN;
  }, [projectIdProp, searchParams]);

  const [items, setItems] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | TxType>("all");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Partial<Transaction>>({});
  const [projects, setProjects] = useState<Array<{ id: number; name: string }>>([]);

  const [form, setForm] = useState<{
    type: TxType;
    amount: string;
    currency: string;
    description: string;
    transaction_date: string;
    category: string;
  }>({
    type: "revenue",
    amount: "0",
    currency: "INR",
    description: "",
    transaction_date: new Date().toISOString().slice(0, 10),
    category: "",
  });

  useEffect(() => {
    // load projects for selector (used when no projectId provided)
    (async () => {
      try {
        const rp = await api.get(`/projects`);
        const data = rp.data ?? [];
        setProjects((Array.isArray(data) ? data : []).map((p: any) => ({ id: p.id, name: p.name })));
      } catch {}
    })();

    if (!projectId || Number.isNaN(projectId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get("/transactions", { params: { project_id: projectId } });
        const list: Transaction[] = res.data ?? [];
        if (!cancelled) setItems(list);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Failed to load transactions");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [projectId]);

  const filtered = useMemo(() => items.filter(t => filter === "all" ? true : t.type === filter), [items, filter]);
  const totals = useMemo(() => {
    const rev = filtered.filter(t => t.type === "revenue").reduce((s, t) => s + Number(t.amount || 0), 0);
    const exp = filtered.filter(t => t.type === "expense").reduce((s, t) => s + Number(t.amount || 0), 0);
    return { revenue: rev, expense: exp, net: rev - exp };
  }, [filtered]);
  const currencyLabel = useMemo(() => {
    const set = new Set(filtered.map(t => t.currency).filter(Boolean));
    if (set.size === 1) return Array.from(set)[0] as string;
    return (typeof window !== 'undefined' && localStorage.getItem('settings.preferences.currency')) || 'INR';
  }, [filtered]);

  async function onCreate() {
    const pid = !projectId || Number.isNaN(projectId) ? Number((document.getElementById('tx-project') as HTMLSelectElement)?.value || NaN) : projectId;
    if (!pid || Number.isNaN(pid)) {
      toast({ variant: "destructive", title: "Select project", description: "Choose a project for this transaction." });
      return;
    }
    const payload = {
      type: form.type,
      amount: Number(form.amount.toString().replace(",", ".")),
      currency: form.currency,
      description: form.description,
      transaction_date: new Date(form.transaction_date).toISOString(),
      category: form.category,
      project_id: pid,
    };
    const tempId = Date.now();
    const optimistic: Transaction = { transaction_id: tempId, project_id: pid, ...payload } as any;
    setItems(prev => [optimistic, ...prev]);
    try {
      const res = await api.post("/transactions", payload);
      const created: Transaction = res.data;
      setItems(prev => prev.map(i => i.transaction_id === tempId ? created : i));
      toast({ title: "Transaction created" });
      setForm({ ...form, description: "", amount: "0", category: "" });
    } catch (e: any) {
      setItems(prev => prev.filter(i => i.transaction_id !== tempId));
      toast({ variant: "destructive", title: "Create failed", description: e?.message ?? "" });
    }
  }

  async function onDelete(id: number) {
    const prev = items;
    setItems(prevItems => prevItems.filter(i => i.transaction_id !== id));
    try {
      await api.delete(`/transactions/${id}`);
      toast({ title: "Transaction deleted" });
    } catch (e: any) {
      setItems(prev); // revert
      toast({ variant: "destructive", title: "Delete failed", description: e?.message ?? "" });
    }
  }

  function startEdit(row: Transaction) {
    setEditingId(row.transaction_id);
    setEditing({ ...row, amount: String(row.amount), transaction_date: row.transaction_date.slice(0, 10) });
  }

  async function saveEdit() {
    if (!editingId) return;
    const payload: any = {
      type: editing.type,
      amount: editing.amount != null ? Number(String(editing.amount).replace(",", ".")) : undefined,
      currency: editing.currency,
      description: editing.description,
      transaction_date: editing.transaction_date ? new Date(String(editing.transaction_date)).toISOString() : undefined,
      category: editing.category,
      project_id: projectId,
    };
    try {
      const res = await api.patch(`/transactions/${editingId}`, payload);
      const updated: Transaction = res.data;
      setItems(prev => prev.map(i => i.transaction_id === editingId ? updated : i));
      setEditingId(null);
      setEditing({});
      toast({ title: "Transaction updated" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Update failed", description: e?.message ?? "" });
    }
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Transactions {Number.isNaN(projectId) ? "" : `· Project #${projectId}`}</h1>
        <div className="flex gap-2">
          <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>All</Button>
          <Button variant={filter === "revenue" ? "default" : "outline"} size="sm" onClick={() => setFilter("revenue")}>Revenue</Button>
          <Button variant={filter === "expense" ? "default" : "outline"} size="sm" onClick={() => setFilter("expense")}>Expense</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="p-3 rounded-md bg-emerald-50 text-emerald-800">
              <div className="opacity-70">Total Revenue</div>
              <div className="text-lg font-semibold">{totals.revenue.toFixed(2)} {currencyLabel}</div>
            </div>
            <div className="p-3 rounded-md bg-red-50 text-red-800">
              <div className="opacity-70">Total Expense</div>
              <div className="text-lg font-semibold">{totals.expense.toFixed(2)} {currencyLabel}</div>
            </div>
            <div className={`p-3 rounded-md ${totals.net >= 0 ? 'bg-blue-50 text-blue-800' : 'bg-orange-50 text-orange-800'}`}>
              <div className="opacity-70">Net</div>
              <div className="text-lg font-semibold">{totals.net.toFixed(2)} {currencyLabel}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2"><Plus className="h-4 w-4" /> New Transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-end">
            {!projectId || Number.isNaN(projectId) ? (
              <div>
                <label className="text-xs">Project</label>
                <select id="tx-project" className="w-full p-2 border rounded-md">
                  <option value="">Select project</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            ) : null}
            <div>
              <label className="text-xs">Type</label>
              <Select value={form.type} onValueChange={(v: any) => setForm(f => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="revenue">Revenue</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs">Amount</label>
              <Input type="number" step="0.01" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs">Currency</label>
              <Input value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value.toUpperCase() }))} />
            </div>
            <div>
              <label className="text-xs">Date</label>
              <Input type="date" value={form.transaction_date} onChange={e => setForm(f => ({ ...f, transaction_date: e.target.value }))} />
            </div>
            <div>
              <label className="text-xs">Category</label>
              <Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} placeholder="e.g., marketing" />
            </div>
            <div className="md:col-span-7">
              <label className="text-xs">Description</label>
              <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What was this for?" />
            </div>
            <div className="md:col-span-7 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setForm({ type: "revenue", amount: "0", currency: "INR", description: "", transaction_date: new Date().toISOString().slice(0,10), category: "" })}>Reset</Button>
              <Button onClick={onCreate}>Create</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading…</div>
          ) : error ? (
            <div className="text-sm text-destructive">{error}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((t) => {
                  const isEdit = editingId === t.transaction_id;
                  return (
                    <TableRow key={t.transaction_id}>
                      <TableCell>
                        {isEdit ? (
                          <Select value={String(editing.type)} onValueChange={(v: any) => setEditing(prev => ({ ...prev, type: v }))}>
                            <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="revenue">Revenue</SelectItem>
                              <SelectItem value="expense">Expense</SelectItem>
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge className={t.type === 'revenue' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}>{t.type}</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {isEdit ? (
                          <div className="flex gap-2">
                            <Input className="h-8 w-28" type="number" step="0.01" value={String(editing.amount ?? t.amount)} onChange={e => setEditing(prev => ({ ...prev, amount: e.target.value }))} />
                            <Input className="h-8 w-20" value={String(editing.currency ?? t.currency)} onChange={e => setEditing(prev => ({ ...prev, currency: e.target.value.toUpperCase() }))} />
                          </div>
                        ) : (
                          <span className="font-medium">{Number(t.amount).toFixed(2)} {t.currency}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isEdit ? (
                          <Input className="h-8" value={String(editing.description ?? t.description)} onChange={e => setEditing(prev => ({ ...prev, description: e.target.value }))} />
                        ) : (
                          <span className="text-muted-foreground">{t.description}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isEdit ? (
                          <Input className="h-8" type="date" value={String(editing.transaction_date ?? t.transaction_date).slice(0,10)} onChange={e => setEditing(prev => ({ ...prev, transaction_date: e.target.value }))} />
                        ) : (
                          new Date(t.transaction_date).toLocaleDateString()
                        )}
                      </TableCell>
                      <TableCell>
                        {isEdit ? (
                          <Input className="h-8" value={String(editing.category ?? t.category)} onChange={e => setEditing(prev => ({ ...prev, category: e.target.value }))} />
                        ) : (
                          t.category || "—"
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {isEdit ? (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" onClick={saveEdit} className="gap-1"><Save className="h-4 w-4" /> Save</Button>
                            <Button size="sm" variant="outline" onClick={() => { setEditingId(null); setEditing({}); }} className="gap-1"><X className="h-4 w-4" /> Cancel</Button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" className="gap-1" onClick={() => startEdit(t)}><Edit className="h-4 w-4" /> Edit</Button>
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => onDelete(t.transaction_id)}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">No transactions</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
