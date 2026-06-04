import { Card } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";


interface MetricCardProps {
  title: string;
  value: React.ReactNode;
  className?: string;
}

function MetricCard({ title, value, className }: MetricCardProps) {
  return (
    <div className={`bg-overview-card text-overview-card-foreground rounded-2xl p-6 flex flex-col justify-center items-center min-h-[120px] ${className}`}>
      <div className="text-2xl font-bold mb-1">{value}</div>
      <div className="text-sm opacity-80">{title}</div>
    </div>
  );
}

export function OverviewWidget() {
  const [projectsCount, setProjectsCount] = useState<number | null>(null);
  const [invoicesCount, setInvoicesCount] = useState<number | null>(null);
  const [paidTotal, setPaidTotal] = useState<number | null>(null);
  const [revenueTotal, setRevenueTotal] = useState<number | null>(null);
  const [expenseTotal, setExpenseTotal] = useState<number | null>(null);
  const [netTotal, setNetTotal] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pr, ir, tr] = await Promise.all([
          api.get('/projects'),
          api.get('/invoices'),
          api.get('/transactions'),
        ]);
        if (cancelled) return;
        const projects = Array.isArray(pr.data) ? pr.data : [];
        const invoices = Array.isArray(ir.data) ? ir.data : [];
        setProjectsCount(projects.length);
        setInvoicesCount(invoices.length);
        const paid = invoices
          .filter((i: any) => i.status === 'paid')
          .reduce((sum: number, i: any) => sum + Number(i.total_amount ?? 0), 0);
        setPaidTotal(paid);
        const txs = Array.isArray(tr.data) ? tr.data : [];
        const rev = txs.filter((t: any) => t.type === 'revenue').reduce((s: number, t: any) => s + Number(t.amount ?? 0), 0);
        const exp = txs.filter((t: any) => t.type === 'expense').reduce((s: number, t: any) => s + Number(t.amount ?? 0), 0);
        setRevenueTotal(rev);
        setExpenseTotal(exp);
        setNetTotal(rev - exp);
      } catch (e) {
        // silent in overview
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <Card className="p-6 bg-overview-card text-overview-card-foreground rounded-3xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Overview</h2>
        <button className="text-overview-card-foreground/60 hover:text-overview-card-foreground">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {paidTotal === null ? (
          <Skeleton className="h-[120px] rounded-2xl" />
        ) : (
          <MetricCard title="Total Paid" value={<AmountWithCurrency amount={paidTotal} />} />
        )}
        {projectsCount === null ? (
          <Skeleton className="h-[120px] rounded-2xl" />
        ) : (
          <MetricCard title="Projects" value={String(projectsCount)} />
        )}
        {invoicesCount === null ? (
          <Skeleton className="h-[120px] rounded-2xl" />
        ) : (
          <MetricCard title="Invoices" value={String(invoicesCount)} />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        {revenueTotal === null ? (
          <Skeleton className="h-[120px] rounded-2xl" />
        ) : (
          <MetricCard title="Revenue (all)" value={<AmountWithCurrency amount={revenueTotal} />} />
        )}
        {expenseTotal === null ? (
          <Skeleton className="h-[120px] rounded-2xl" />
        ) : (
          <MetricCard title="Expense (all)" value={<AmountWithCurrency amount={expenseTotal} />} />
        )}
        {netTotal === null ? (
          <Skeleton className="h-[120px] rounded-2xl" />
        ) : (
          <MetricCard title="Net (all)" value={<AmountWithCurrency amount={netTotal} />} />
        )}
      </div>
    </Card>
  );
}

function AmountWithCurrency({ amount }: { amount: number }) {
  const pref = (typeof window !== 'undefined' && localStorage.getItem('settings.preferences.currency')) || 'INR';
  return <span>{new Intl.NumberFormat().format(amount)} {pref}</span>;
}
