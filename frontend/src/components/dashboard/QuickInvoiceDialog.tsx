import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";

type ProjectOpt = { id: number; name: string };

export function QuickInvoiceDialog({ open, onOpenChange, onSaved }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved?: (inv: any) => void;
}) {
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectOpt[]>([]);

  const [invoice_number, setInvoiceNumber] = useState("");
  const [client_name, setClientName] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [issue_date, setIssueDate] = useState(new Date().toISOString().slice(0,10));
  const [due_date, setDueDate] = useState(new Date(Date.now()+7*86400000).toISOString().slice(0,10));
  const [project_id, setProjectId] = useState<number | "">("");
  const [description, setDescription] = useState("Service");
  const [amount, setAmount] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const rp = await api.get(`/projects`);
        const data = rp.data ?? [];
        setProjects((Array.isArray(data) ? data : []).map((p: any) => ({ id: p.id, name: p.name })));
      } catch {}
    })();
  }, [open]);

  async function save() {
    try {
      const total = Number((amount || "0").toString().replace(",", "."));
      const payload = {
        invoice_number,
        client_name,
        line_items: [{ description, quantity: 1, rate: total, amount: total }],
        total_amount: total,
        currency,
        issue_date: new Date(issue_date).toISOString(),
        due_date: new Date(due_date).toISOString(),
        status: "draft",
        project_id: project_id === "" ? null : project_id,
      };
      const res = await api.post(`/invoices`, payload);
      toast({ title: "Invoice created" });
      onSaved?.(res.data);
      onOpenChange(false);
      // reset
      setInvoiceNumber(""); setClientName(""); setAmount(""); setDescription("Service"); setProjectId("");
    } catch (e: any) {
      toast({ variant: "destructive", title: "Save failed", description: e?.message ?? "" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>New Invoice</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-sm">Invoice Number</label>
            <Input value={invoice_number} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="INV-0001" />
          </div>
          <div>
            <label className="text-sm">Client Name</label>
            <Input value={client_name} onChange={(e) => setClientName(e.target.value)} placeholder="ACME Inc." />
          </div>
          <div>
            <label className="text-sm">Issue Date</label>
            <Input type="date" value={issue_date} onChange={(e) => setIssueDate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Due Date</label>
            <Input type="date" value={due_date} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Project (optional)</label>
            <select className="w-full p-2 border rounded-md" value={project_id ?? ""} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : "") }>
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm">Currency</label>
            <Input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} disabled />
          </div>
          <div className="md:col-span-2 grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-sm">Item Description</label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <label className="text-sm">Amount</label>
              <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="flex-1" onClick={save} disabled={!invoice_number || !client_name}>Create</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
