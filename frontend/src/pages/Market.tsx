import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, LineChart, Sparkles, Globe, ArrowUpRight, ArrowDownRight } from "lucide-react";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  LineChart as RLineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
} from "recharts";

type SeriesPoint = { date: string; price: number; volume: number; momentum: number };

const chartConfig = {
  price: { label: "Price", color: "#3b82f6" },
  volume: { label: "Volume", color: "#a78bfa" },
  momentum: { label: "Momentum", color: "#10b981" },
};

export default function Market() {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("global");
  const [sector, setSector] = useState("all");
  const [range, setRange] = useState("1M");
  const [currency, setCurrency] = useState(
    (typeof window !== "undefined" && (localStorage.getItem("settings.preferences.currency") || "INR")) || "INR"
  );
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SeriesPoint[]>([]);

  const analyze = async () => {
    setLoading(true);
    // Simulate analysis delay and generate demo data
    await new Promise((r) => setTimeout(r, 600));
    const days = range === "1W" ? 7 : range === "3M" ? 90 : range === "1Y" ? 365 : 30;
    const base = Math.max(20, Math.random() * 100);
    const points: SeriesPoint[] = Array.from({ length: days }, (_, i) => {
      const t = i / days;
      const noise = (Math.sin(i / 3) + Math.cos(i / 7)) * 1.5;
      const trend = base * (1 + 0.15 * t); // mild up trend
      const price = Math.max(5, trend + noise * 2);
      const volume = Math.round(100 + Math.abs(noise) * 40 + Math.random() * 25);
      const momentum = Number(((price - base) / base) * 100);
      const d = new Date();
      d.setDate(d.getDate() - (days - i));
      return { date: d.toLocaleDateString(), price, volume, momentum };
    });
    setData(points);
    setLoading(false);
  };

  const latest = data.at(-1);
  const first = data.at(0);
  const pct = useMemo(() => {
    if (!first || !latest) return 0;
    return Number((((latest.price - first.price) / first.price) * 100).toFixed(2));
  }, [first, latest]);
  const volAvg = useMemo(() => (data.length ? Math.round(data.reduce((s, p) => s + p.volume, 0) / data.length) : 0), [data]);

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Market Analysis</h1>
          <p className="text-muted-foreground">Prototype for upcoming AI-driven insights</p>
        </div>
        <Badge variant="secondary" className="gap-1"><Sparkles className="h-3 w-3" /> Prototype</Badge>
      </div>

      <Card className="border-primary/10 bg-gradient-to-br from-primary/5 via-background to-background">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">Parameters</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="text-xs text-muted-foreground">Ticker / Keyword</label>
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. AAPL, energy, EUR" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Region</label>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger><SelectValue placeholder="Region" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="global">Global</SelectItem>
                <SelectItem value="us">United States</SelectItem>
                <SelectItem value="eu">Europe</SelectItem>
                <SelectItem value="apac">APAC</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Sector</label>
            <Select value={sector} onValueChange={setSector}>
              <SelectTrigger><SelectValue placeholder="Sector" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="tech">Technology</SelectItem>
                <SelectItem value="energy">Energy</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="health">Healthcare</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Range</label>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger><SelectValue placeholder="Range" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1W">1W</SelectItem>
                <SelectItem value="1M">1M</SelectItem>
                <SelectItem value="3M">3M</SelectItem>
                <SelectItem value="1Y">1Y</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Currency</label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger><SelectValue placeholder="Currency" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="INR">INR</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-5 flex items-center justify-end gap-3">
            <Button variant="outline" className="gap-2" onClick={() => { setQuery(""); setData([]); }}>
              Clear
            </Button>
            <Button className="gap-2" onClick={analyze} disabled={loading}>
              <TrendingUp className="h-4 w-4" /> Analyze
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Trend Score</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="flex items-center gap-2 text-2xl font-semibold">
                <LineChart className="h-5 w-5 text-primary" />
                {(Math.min(100, Math.max(0, Math.round((pct + 50)))))}%
                {pct >= 0 ? <ArrowUpRight className="h-4 w-4 text-emerald-600" /> : <ArrowDownRight className="h-4 w-4 text-red-600" />}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Change over selected range</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Volatility</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-semibold">{Math.max(3, Math.round((data.slice(-20).reduce((s, p) => s + Math.abs(p.momentum), 0) / Math.max(1, data.slice(-20).length)))).toFixed(0)}%</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Avg. absolute momentum</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Avg. Volume</CardTitle></CardHeader>
          <CardContent>
            {loading ? <Skeleton className="h-8 w-24" /> : (
              <div className="text-2xl font-semibold">{volAvg.toLocaleString()}</div>
            )}
            <p className="text-xs text-muted-foreground mt-1">Units per day</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Region</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-2xl font-semibold">
              <Globe className="h-5 w-5 text-muted-foreground" /> {region.toUpperCase()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{sector === 'all' ? 'All sectors' : sector}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="news">News</TabsTrigger>
          <TabsTrigger value="competitors">Competitors</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Price & Volume</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-48 w-full" />
              ) : data.length === 0 ? (
                <div className="text-sm text-muted-foreground">Run an analysis to see the chart.</div>
              ) : (
                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                  <ResponsiveContainer>
                    <AreaChart data={data} margin={{ left: 8, right: 8 }}>
                      <defs>
                        <linearGradient id="fillPrice" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" hide tickLine axisLine />
                      <YAxis hide tickLine axisLine />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area type="monotone" dataKey="price" stroke="#3b82f6" fill="url(#fillPrice)" strokeWidth={2} />
                      <Bar dataKey="volume" fill="#a78bfa" opacity={0.5} barSize={6} />
                      <ChartLegend content={<ChartLegendContent />} />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">AI Insights (Preview)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <span className="h-2 w-2 mt-1.5 rounded-full bg-emerald-500" />
                Momentum shows gradual improvement across the selected period.
              </div>
              <div className="flex items-start gap-2">
                <span className="h-2 w-2 mt-1.5 rounded-full bg-amber-500" />
                Volume spikes correlate with short-term dips, indicating accumulation.
              </div>
              <div className="flex items-start gap-2">
                <span className="h-2 w-2 mt-1.5 rounded-full bg-blue-500" />
                Consider monitoring macro events for {region.toUpperCase()} in the {sector} sector.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Momentum</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-48 w-full" />
              ) : data.length === 0 ? (
                <div className="text-sm text-muted-foreground">Run an analysis to see the chart.</div>
              ) : (
                <ChartContainer config={chartConfig} className="h-[260px] w-full">
                  <RLineChart data={data} margin={{ left: 8, right: 8 }}>
                    <XAxis dataKey="date" hide tickLine axisLine />
                    <YAxis hide tickLine axisLine />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line dataKey="momentum" stroke="#10b981" dot={false} strokeWidth={2} />
                  </RLineChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Volume Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <Skeleton className="h-48 w-full" />
              ) : data.length === 0 ? (
                <div className="text-sm text-muted-foreground">Run an analysis to see the chart.</div>
              ) : (
                <ChartContainer config={chartConfig} className="h-[240px] w-full">
                  <BarChart data={data.slice(-Math.min(20, data.length))} margin={{ left: 8, right: 8 }}>
                    <XAxis dataKey="date" hide tickLine axisLine />
                    <YAxis hide tickLine axisLine />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="volume" fill="#a78bfa" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="news" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Recent Headlines (Demo)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <div className="truncate pr-2">Sector rotation hints at improving risk appetite in {region.toUpperCase()}.</div>
                <Badge variant="secondary">Positive</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="truncate pr-2">Energy prices ease; mixed implications for {sector} margins.</div>
                <Badge variant="outline">Neutral</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="truncate pr-2">Policy update: regulators signal stable outlook near-term.</div>
                <Badge variant="destructive">Negative</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="competitors" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Peer Snapshot</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              {[
                { name: "Alpha Corp", change: 2.3 },
                { name: "Beta Ltd", change: -0.8 },
                { name: "Gamma PLC", change: 1.1 },
                { name: "Delta Inc", change: 3.6 },
                { name: "Omega Co", change: -1.4 },
                { name: "Sigma SA", change: 0.2 },
              ].map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-md border p-3">
                  <div className="font-medium truncate pr-2">{c.name}</div>
                  <div className={c.change >= 0 ? "text-emerald-600" : "text-red-600"}>
                    {c.change}% {c.change >= 0 ? "▲" : "▼"}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
