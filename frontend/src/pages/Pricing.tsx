// src/pages/Pricing.tsx
import { useEffect, useMemo, useState } from "react";
import { Trash2, Calculator, History, Zap, RefreshCcw, ChevronDown, Pencil, Check, X } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { PricingInputPayload, PricingResultPayload, PricingSnapshot } from "@/types/pricing";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ReferenceLine,
} from "recharts";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

const API = (import.meta as any).env?.VITE_API_URL ?? "http://localhost:8000";

export default function PricingPage() {
  const { user, loading: userLoading } = useCurrentUser();
  const { toast } = useToast();

  // Removed lists/templates state for a focused page

  // --- Calculator form state ---
  const [calc, setCalc] = useState<PricingInputPayload>({
    Domain: "Web Development",
    Experience_Years: 3,
    Projects_Completed: 30,
    Avg_Rating: 4.7,
    Retention_Rate: 70,
    Premium_Certified: 0,
    Portfolio_Pieces_Count: 12,
    Learning_Hours_Per_Week: 5,
    Is_New: 0,
    hours: 40,
    margin: 1.25,
    months: 1,
    vat: undefined,
  });
  const [calculating, setCalculating] = useState(false);
  const [calcResult, setCalcResult] = useState<PricingResultPayload | null>(null);
  const [snapshots, setSnapshots] = useState<PricingSnapshot[]>([]);
  const [tab, setTab] = useState<"calculator" | "snapshots">("calculator");
  const [snapDomain, setSnapDomain] = useState<string>("all");
  const [snapQuery, setSnapQuery] = useState<string>("");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState<string>("");

  // Stable auth header
  const token = typeof window !== "undefined" ? window.localStorage.getItem("access_token") : null;
  const authHeaders = useMemo<HeadersInit | undefined>(() => (
    token ? { Authorization: `Bearer ${token}` } : undefined
  ), [token]);

  const loadSnapshots = async () => {
    if (!authHeaders) return;
    try {
      const r = await fetch(`${API}/pricing/snapshots`, { headers: authHeaders });
      if (!r.ok) throw new Error(await r.text());
      const data: PricingSnapshot[] = await r.json();
      setSnapshots(data);
    } catch (e: any) {
      toast({ variant: "destructive", description: `Failed to load snapshots: ${String(e?.message || e)}` });
    }
  };

  // No lists/templates fetching on this page

  // Load snapshots
  useEffect(() => {
    if (!user || !authHeaders) return;
    loadSnapshots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authHeaders]);

  // Calculate and auto-save snapshot
  const handleCalculate = async () => {
    if (!authHeaders) {
      toast({ variant: "destructive", description: "Login to calculate" });
      return;
    }
    setCalculating(true);
    try {
      const r = await fetch(`${API}/pricing/calculate_inr`, {
        method: "POST",
        headers: { ...(authHeaders || {}), "Content-Type": "application/json" },
        body: JSON.stringify(calc),
      });
      if (!r.ok) throw new Error(await r.text());
      const data: PricingResultPayload = await r.json();
      setCalcResult(data);
      await loadSnapshots();
      toast({ description: "Calculated and saved snapshot" });
    } catch (e: any) {
      toast({ variant: "destructive", description: e?.message ?? "Failed to calculate" });
    } finally {
      setCalculating(false);
    }
  };

  // Snapshot management
  const handleDeleteSnapshot = async (id: number) => {
    if (!authHeaders) return;
    try {
      const r = await fetch(`${API}/pricing/snapshots/${id}`, { method: "DELETE", headers: authHeaders });
      if (!r.ok) throw new Error(await r.text());
      setSnapshots((prev) => prev.filter((s) => s.id !== id));
      toast({ description: "Snapshot deleted" });
    } catch (e: any) {
      toast({ variant: "destructive", description: e?.message ?? "Failed to delete snapshot" });
    }
  };

  const handleDeleteAllSnapshots = async () => {
    if (!authHeaders) return;
    const ok = window.confirm("Delete all snapshots? This cannot be undone.");
    if (!ok) return;
    try {
      const r = await fetch(`${API}/pricing/snapshots`, { method: "DELETE", headers: authHeaders });
      if (!r.ok) throw new Error(await r.text());
      setSnapshots([]);
      toast({ description: "All snapshots deleted" });
    } catch (e: any) {
      toast({ variant: "destructive", description: e?.message ?? "Failed to delete snapshots" });
    }
  };

  const handleRerunSnapshot = (s: PricingSnapshot) => {
    setCalc(s.payload_json as any);
    setTab("calculator");
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast({ description: "Snapshot loaded into calculator" });
  };

  const handleStartRename = (s: PricingSnapshot) => {
    setRenamingId(s.id);
    const currentTitle = (s.result_json as any)?.title ?? "";
    setRenameValue(currentTitle);
  };

  const handleSubmitRename = async (s: PricingSnapshot) => {
    if (!authHeaders) return;
    try {
      const r = await fetch(`${API}/pricing/snapshots/${s.id}`, {
        method: "PATCH",
        headers: { ...(authHeaders || {}), "Content-Type": "application/json" },
        body: JSON.stringify({ title: renameValue || "" }),
      });
      if (!r.ok) throw new Error(await r.text());
      const updated: PricingSnapshot = await r.json();
      setSnapshots((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
      setRenamingId(null);
      setRenameValue("");
      toast({ description: "Snapshot renamed" });
    } catch (e: any) {
      toast({ variant: "destructive", description: e?.message ?? "Failed to rename snapshot" });
    }
  };

  const snapDomains = useMemo(
    () => Array.from(new Set(snapshots.map((s) => s.payload_json.Domain))).sort(),
    [snapshots]
  );

  const filteredSnapshots = useMemo(() => {
    const arr = snapshots.filter((s) => {
      const domainOk = snapDomain === "all" || s.payload_json.Domain === snapDomain;
      const q = snapQuery.trim().toLowerCase();
      const text = `${s.payload_json.Domain} ${s.result_json.seniority}`.toLowerCase();
      const queryOk = !q || text.includes(q);
      return domainOk && queryOk;
    });
    arr.sort((a, b) => {
      const da = new Date(a.created_at).getTime();
      const db = new Date(b.created_at).getTime();
      return sortDir === "desc" ? db - da : da - db;
    });
    return arr;
  }, [snapshots, snapDomain, snapQuery, sortDir]);



  // Loading placeholders
  if (userLoading && !user) {
    return (
      <div className="p-6 space-y-4">
        <div className="h-6 w-40 rounded bg-muted" />
        <div className="h-10 w-full rounded bg-muted" />
        <div className="h-24 w-full rounded bg-muted" />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <h1 className="text-2xl font-bold">Pricing</h1>

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
        <TabsList>
          <TabsTrigger value="calculator"><Calculator className="h-4 w-4 mr-1"/> Calculator</TabsTrigger>
          <TabsTrigger value="snapshots"><History className="h-4 w-4 mr-1"/> Snapshots</TabsTrigger>
        </TabsList>

        {/* Calculator */}
        <TabsContent value="calculator" className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-yellow-500"/> Smart Pricing Calculator</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left: Inputs */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-3">
                    <Label>Domain</Label>
                    <Select value={calc.Domain} onValueChange={(v) => setCalc(s => ({ ...s, Domain: v }))}>
                      <SelectTrigger><SelectValue placeholder="Select domain"/></SelectTrigger>
                      <SelectContent>
                        {['Web Development','Data Analysis','Graphic Design','Content Writing','Digital Marketing'].map(d => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Experience (years)</Label>
                      <Input type="number" value={calc.Experience_Years}
                        onChange={e => setCalc(s => ({...s, Experience_Years: Number(e.target.value)}))} />
                    </div>
                    <div>
                      <Label>Projects completed</Label>
                      <Input type="number" value={calc.Projects_Completed}
                        onChange={e => setCalc(s => ({...s, Projects_Completed: Number(e.target.value)}))} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label>Rating (0-5)</Label>
                      <Input type="number" step="0.1" value={calc.Avg_Rating}
                        onChange={e => setCalc(s => ({...s, Avg_Rating: Number(e.target.value)}))} />
                    </div>
                    <div>
                      <Label>Retention %</Label>
                      <Input type="number" value={calc.Retention_Rate}
                        onChange={e => setCalc(s => ({...s, Retention_Rate: Number(e.target.value)}))} />
                    </div>
                    <div className="flex items-end gap-2">
                      <Switch checked={!!calc.Premium_Certified} onCheckedChange={(v) => setCalc(s => ({...s, Premium_Certified: v ? 1 : 0}))}/>
                      <Label>Premium certified</Label>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Portfolio pieces</Label>
                      <Input type="number" value={calc.Portfolio_Pieces_Count}
                        onChange={e => setCalc(s => ({...s, Portfolio_Pieces_Count: Number(e.target.value)}))} />
                    </div>
                    <div>
                      <Label>Learning hours/week</Label>
                      <Input type="number" value={calc.Learning_Hours_Per_Week}
                        onChange={e => setCalc(s => ({...s, Learning_Hours_Per_Week: Number(e.target.value)}))} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={!!calc.Is_New} onCheckedChange={(v) => setCalc(s => ({...s, Is_New: v ? 1 : 0}))} />
                    <Label>New to the field</Label>
                  </div>
                </div>

                {/* Right: Commercial assumptions */}
                <div className="space-y-6">
                  <div>
                    <Label>Hours</Label>
                    <Slider value={[calc.hours]} min={10} max={200} step={5}
                      onValueChange={(v) => setCalc(s => ({...s, hours: v[0]}))}/>
                    <div className="text-xs text-muted-foreground mt-1">{calc.hours} hours</div>
                  </div>
                  <div>
                    <Label>Margin</Label>
                    <Slider value={[calc.margin]} min={1.0} max={2.0} step={0.05}
                      onValueChange={(v) => setCalc(s => ({...s, margin: Number(v[0].toFixed(2))}))}/>
                    <div className="text-xs text-muted-foreground mt-1">x{calc.margin.toFixed(2)}</div>
                  </div>
                  <div>
                    <Label>Months (retainer)</Label>
                    <Slider value={[calc.months]} min={1} max={12} step={1}
                      onValueChange={(v) => setCalc(s => ({...s, months: v[0]}))}/>
                    <div className="text-xs text-muted-foreground mt-1">{calc.months} month(s)</div>
                  </div>
                  <div>
                    <Label>VAT (optional)</Label>
                    <Input type="number" step="0.01" placeholder="0.21 for 21%"
                      value={calc.vat ?? ""}
                      onChange={e => setCalc(s => ({...s, vat: e.target.value === "" ? undefined : Number(e.target.value)}))}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={handleCalculate} disabled={calculating}>
                  {calculating ? "Calculating…" : "Calculate & Save"}
                </Button>
              </div>

              {/* Result */}
              {calcResult && (
                <div className="mt-6 space-y-4">
                  <div className="p-4 rounded-lg bg-muted/40 border animate-in fade-in-50">
                    <div className="text-sm text-muted-foreground">Recommended range</div>
                    <div className="text-2xl font-semibold">
                      ₹ {calcResult.recommended_range_net_inr.min.toLocaleString()} – {calcResult.recommended_range_net_inr.max.toLocaleString()} net/hour
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 transition-all duration-300">
                    {(["min", "med", "max"] as const).map((key) => (
                      <Card key={key} className="hover:shadow-sm transition-all duration-300">
                        <CardHeader>
                          <CardTitle className="capitalize">{key} quote</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                          <div className="text-2xl font-semibold animate-in fade-in-50">
                            ₹ {calcResult.quotes[key].rate_net_inr.toLocaleString()}/h
                          </div>
                          <div className="text-muted-foreground">Hourly total: ₹ {calcResult.quotes[key].hourly_total_net_inr.toLocaleString()}</div>
                          <div className="text-muted-foreground">Fixed total: ₹ {calcResult.quotes[key].fixed_total_net_inr.toLocaleString()}</div>
                          <div className="text-muted-foreground">Retainer/month: ₹ {calcResult.quotes[key].retainer_monthly_net_inr.toLocaleString()}</div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Chart */}
                  <Card className="mt-2">
                    <CardHeader>
                      <CardTitle className="text-base">Rate vs. Market Band</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={{ rate: { label: "Net rate", color: "hsl(var(--primary))" } } as ChartConfig} className="h-56">
                        <BarChart data={(calcResult ? (["min","med","max"] as const).map(k => ({ k, rate: Number(calcResult.quotes[k].rate_net_inr || 0) })) : []) as Array<{k:string, rate:number}>}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="k" tickLine={false} axisLine={false} />
                          <YAxis tickLine={false} axisLine={false} width={40} />
                          {calcResult?.market_band_net_inr.low != null && (
                            <ReferenceLine y={calcResult.market_band_net_inr.low} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" label={{ value: "market low", position: "insideTopLeft", fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                          )}
                          {calcResult?.market_band_net_inr.high != null && (
                            <ReferenceLine y={calcResult.market_band_net_inr.high} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" label={{ value: "market high", position: "insideTopLeft", fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                          )}
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="rate" radius={[6, 6, 0, 0]} isAnimationActive fill="var(--color-rate)" />
                        </BarChart>
                      </ChartContainer>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        

        {/* Snapshots */}
        <TabsContent value="snapshots" className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300 overflow-hidden">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h2 className="text-lg font-semibold">My Snapshots</h2>
            <div className="flex gap-2 items-center flex-wrap md:items-center">
              <Select value={snapDomain} onValueChange={setSnapDomain}>
                <SelectTrigger className="h-9 w-full md:w-40"><SelectValue placeholder="Filter domain"/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All domains</SelectItem>
                  {snapDomains.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                placeholder="Search…"
                value={snapQuery}
                onChange={(e) => setSnapQuery(e.target.value)}
                className="h-9 w-full md:w-48"
              />
              <Button variant="secondary" className="h-9" onClick={() => setSortDir((d) => (d === "desc" ? "asc" : "desc"))}>
                {sortDir === "desc" ? "Newest" : "Oldest"}
              </Button>
              <Button variant="destructive" className="h-9" onClick={handleDeleteAllSnapshots} disabled={snapshots.length === 0}>
                <Trash2 className="h-4 w-4 mr-2"/> Delete all
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="pt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSnapshots.length === 0 && (
                <div className="text-muted-foreground">No snapshots yet. Run the calculator to create one.</div>
              )}
              {filteredSnapshots.map(s => (
                <Collapsible key={s.id} className="group">
                  <Card className="transition-all duration-300 hover:shadow-md border-border/60 hover:border-primary/40">
                    <CardHeader className="grid gap-2 md:grid-cols-[1fr_auto] items-start">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          {renamingId === s.id ? (
                            <>
                              <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} placeholder="Snapshot title" className="h-8 w-full md:w-56" />
                              <Button variant="secondary" size="icon" className="h-8 w-8" title="Save" onClick={() => handleSubmitRename(s)}>
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" title="Cancel" onClick={() => setRenamingId(null)}>
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          ) : (
                            <>
                              <CardTitle className="text-base leading-tight truncate">
                                {(s.result_json as any)?.title && String((s.result_json as any).title).trim().length > 0
                                  ? <span className="font-semibold">{(s.result_json as any).title}</span>
                                  : <span className="font-semibold">{s.payload_json.Domain}</span>
                                }
                              </CardTitle>
                              <Button variant="ghost" size="icon" className="h-7 w-7" title="Rename" onClick={() => handleStartRename(s)}>
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <span>{new Date(s.created_at).toLocaleString()}</span>
                          <Badge variant="secondary" className="h-5 px-2">{s.payload_json.Domain}</Badge>
                          <Badge variant="outline" className="h-5 px-2 capitalize">{s.result_json.seniority}</Badge>
                        </div>
                      </div>
                      <div className="flex gap-1 md:gap-2 flex-wrap w-full md:w-auto justify-start md:justify-end mt-1 md:mt-0">
                        {renamingId !== s.id && (
                          <>
                            <Button variant="ghost" size="icon" className="h-8 w-8" title="Re-run" onClick={() => handleRerunSnapshot(s)}>
                              <RefreshCcw className="h-4 w-4"/>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Delete" onClick={() => handleDeleteSnapshot(s.id)}>
                              <Trash2 className="h-4 w-4"/>
                            </Button>
                            <CollapsibleTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" title="Details">
                                <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180"/>
                              </Button>
                            </CollapsibleTrigger>
                          </>
                        )}
                      </div>
                    </CardHeader>
                    <CollapsibleContent>
                      <CardContent className="space-y-3 text-sm">
                        <div className="p-3 rounded-lg bg-muted/40 border">
                          <div className="text-xs text-muted-foreground">Recommended net hourly</div>
                          <div className="text-lg font-semibold">₹ {s.result_json.recommended_range_net_inr.min.toLocaleString()} – {s.result_json.recommended_range_net_inr.max.toLocaleString()}</div>
                        </div>
                        <div className="text-xs text-muted-foreground">Market band: ₹ {s.result_json.market_band_net_inr.low.toLocaleString()} – {s.result_json.market_band_net_inr.high.toLocaleString()}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                          {(["min","med","max"] as const).map((k) => (
                            <div key={k} className="p-3 rounded-md border hover:bg-muted/40 transition-colors">
                              <div className="text-xs text-muted-foreground capitalize">{k} quote</div>
                              <div className="text-base font-semibold">₹ {s.result_json.quotes[k].rate_net_inr.toLocaleString()}/h</div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Card>
                </Collapsible>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
