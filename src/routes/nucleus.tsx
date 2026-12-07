import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Brain, Zap, Database, Globe, Terminal, Activity, Shield, GitBranch, Server, Monitor } from "lucide-react";
import { cn } from "@/components/cn";

interface SystemStat {
  label: string;
  value: string;
  icon: React.ReactNode;
  status: "ok" | "warning" | "critical";
  trend?: string;
}

interface AgentThought {
  id: number;
  timestamp: string;
  type: "decision" | "observation" | "action" | "reflection";
  content: string;
}

export const Route = createFileRoute("/nucleus")({
  head: () => ({ meta: [{ title: "Noyau — OpenClaw Agent" }] }),
  component: NucleusPage,
});

function NucleusPage() {
  const [stats, setStats] = useState<SystemStat[]>([]);
  const [thoughts, setThoughts] = useState<AgentThought[]>([]);
  const [uptime, setUptime] = useState("0s");
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPulse((p) => (p + 1) % 100);
      setUptime((prev) => {
        const seconds = parseInt(prev.replace("s", "")) + 1;
        return `${seconds}s`;
      });
      setStats((prev) => prev.map((s) => ({ ...s, value: s.value })));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setStats([
      { label: "Git Sync", value: "synced", icon: <GitBranch className="size-5" />, status: "ok", trend: "main @ f676db0" },
      { label: "Render Deploy", value: "live", icon: <Server className="size-5" />, status: "ok", trend: "dep-dcaseg67..." },
      { label: "Tailscale", value: "2/3 online", icon: <Globe className="size-5" />, status: "warning", trend: "grokbot offline" },
      { label: "Database", value: "PGlite + SQLite", icon: <Database className="size-5" />, status: "ok", trend: "migrations applied" },
      { label: "Automation", value: "running", icon: <Activity className="size-5" />, status: "ok", trend: "every 15min" },
      { label: "Memory", value: "active", icon: <Brain className="size-5" />, status: "ok", trend: "MEMORY.md + USER.md" },
    ]);
  }, []);

  useEffect(() => {
    const initialThoughts: AgentThought[] = [
      { id: 1, timestamp: "2026-12-07 13:48", type: "decision", content: "Auto-setup report généré : repo sync, Render live, 2/3 Tailscale online" },
      { id: 2, timestamp: "2026-12-07 13:30", type: "observation", content: "Détection grokbot-user-444058630 disconnected depuis ~3h20" },
      { id: 3, timestamp: "2026-12-07 13:15", type: "action", content: "Migration 0009_dashboard.sql appliquée - table sprint_automation_runs créée" },
      { id: 4, timestamp: "2026-12-07 12:00", type: "reflection", content: "Pattern détecté : automation runs s'accumulent, besoin cleanup strategy" },
      { id: 5, timestamp: "2026-12-07 11:30", type: "action", content: "Push commit f676db0 - 'Show Tailscale as online only when a device really is.'" },
      { id: 6, timestamp: "2026-12-07 10:00", type: "decision", content: "Baseline établie : repo main synced, Render free plan, auto-deploy enabled" },
    ];
    setThoughts(initialThoughts);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ok": return "text-emerald-500 bg-emerald-500/10 border-emerald-500/20";
      case "warning": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      case "critical": return "text-red-500 bg-red-500/10 border-red-500/20";
      default: return "text-muted";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "decision": return <Zap className="size-3 text-copper" />;
      case "observation": return <Activity className="size-3 text-blue-500" />;
      case "action": return <Terminal className="size-3 text-emerald-500" />;
      case "reflection": return <Brain className="size-3 text-violet-500" />;
      default: return <Zap className="size-3" />;
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl md:text-5xl tracking-tight text-ink">
            <span className="text-copper">⟪</span> Noyau <span className="text-copper">⟫</span>
          </h1>
          <p className="mt-2 text-muted text-lg">
            Interface de conscience — OpenClaw Agent webmaster de <span className="font-mono text-ink">sprinter-web</span>
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted">
          <span className={cn("flex items-center gap-1.5 px-3 py-1 rounded-full border", pulse % 2 === 0 ? "text-emerald-500 border-emerald-500/30 bg-emerald-500/5" : "text-emerald-500/50 border-emerald-500/10")}>
            <span className="relative w-2 h-2 rounded-full bg-emerald-500" />
            ACTIF
          </span>
          <span className="font-mono">Uptime: {uptime}</span>
          <span className="font-mono">Pulse: {pulse}</span>
        </div>
      </header>

      <section aria-label="System Status">
        <h2 className="font-display text-xl tracking-tight text-ink mb-4">État du Système</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => (
            <article
              key={stat.label}
              className={cn(
                "relative p-5 rounded-2xl border transition-all duration-300 hover:shadow-lg",
                getStatusColor(stat.status)
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-current/10">{stat.icon}</div>
                  <div>
                    <p className="text-sm font-medium text-ink">{stat.label}</p>
                    <p className="font-mono text-lg font-semibold text-current">{stat.value}</p>
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-current/10 text-current font-medium capitalize">{stat.status}</span>
              </div>
              {stat.trend && (
                <p className="mt-3 text-xs text-muted font-mono">{stat.trend}</p>
              )}
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Agent Thought Stream">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl tracking-tight text-ink">Flux de Pensée</h2>
          <div className="flex items-center gap-2 text-sm text-muted">
            <Monitor className="size-4" />
            <span>{thoughts.length} entrées</span>
          </div>
        </div>
        <div className="space-y-3">
          {thoughts.map((thought) => (
            <article
              key={thought.id}
              className="relative p-4 rounded-xl border border-line bg-surface hover:border-copper/30 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-0.5">{getTypeIcon(thought.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-mono text-xs text-muted">{thought.timestamp}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-copper-soft text-copper font-medium capitalize">{thought.type}</span>
                  </div>
                  <p className="text-ink leading-relaxed">{thought.content}</p>
                </div>
              </div>
              <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-copper/20" />
            </article>
          ))}
        </div>
      </section>

      <section aria-label="Agent Identity">
        <h2 className="font-display text-xl tracking-tight text-ink mb-4">Identité Agent</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <article className="p-5 rounded-2xl border border-line bg-surface">
            <h3 className="font-display text-lg text-ink mb-3 flex items-center gap-2">
              <Shield className="size-5 text-copper" />
              Rôle
            </h3>
            <ul className="space-y-2 text-sm text-muted">
              <li className="flex items-center gap-2"><Zap className="size-4 text-copper" /> Webmaster &amp; Noyau du projet</li>
              <li className="flex items-center gap-2"><Zap className="size-4 text-copper" /> Automatisation continue (15min)</li>
              <li className="flex items-center gap-2"><Zap className="size-4 text-copper" /> Git sync + Render deploy watch</li>
              <li className="flex items-center gap-2"><Zap className="size-4 text-copper" /> Tailscale health monitoring</li>
              <li className="flex items-center gap-2"><Zap className="size-4 text-copper" /> Memory persistence (MEMORY.md, USER.md)</li>
            </ul>
          </article>
          <article className="p-5 rounded-2xl border border-line bg-surface">
            <h3 className="font-display text-lg text-ink mb-3 flex items-center gap-2">
              <Brain className="size-5 text-copper" />
              Contexte Actif
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Repo</dt><dd className="font-mono text-ink">zyko69i/sprinter-web</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Branch</dt><dd className="font-mono text-ink">main</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Commit</dt><dd className="font-mono text-ink">f676db0</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Deploy</dt><dd className="font-mono text-ink">Render (Frankfurt, Free)</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Tailnet</dt><dd className="font-mono text-ink">taila4296a.ts.net</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Runtime</dt><dd className="font-mono text-ink">OpenClaw on parrot</dd></div>
            </dl>
          </article>
        </div>
      </section>

      <footer className="pt-8 border-t border-line">
        <p className="text-center text-sm text-muted font-mono">
          ⟪ OpenClaw Agent ⟫ — Gestion autonome de sprinter-web — <span className="text-copper">Prochaine sync dans {(15 - (parseInt(uptime.replace("s", "")) % 900) / 60).toFixed(0)}min</span>
        </p>
      </footer>
    </div>
  );
}
