import { useState } from "react";
import { Search, MapPin, Phone, Globe, Building2, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "./cn";

export function CompanySearch() {
  const [form, setForm] = useState({ siren: "", address: "", phone: "", city: "" });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSearched(true);
    const params = new URLSearchParams();
    if (form.siren) params.set("siren", form.siren);
    if (form.address) params.set("address", form.address);
    if (form.phone) params.set("phone", form.phone);
    if (form.city) params.set("city", form.city);
    try {
      const res = await fetch("/api/companies/search?" + params.toString());
      if (!res.ok) throw new Error("Erreur lors de la recherche");
      const data = await res.json();
      setResults(data.companies || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const markNeedsWebService = async (id) => {
    try {
      const res = await fetch("/api/companies/" + id + "/needs-web", { method: "PATCH" });
      if (!res.ok) throw new Error("Erreur lors de la mise à jour");
      setResults(prev => prev.map(c => c.id === id ? { ...c, needs_web_service: true } : c));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la mise à jour");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-ink flex items-center gap-2">
            <Building2 className="size-6 text-copper" /> Recherche d'entreprises
          </h2>
          <p className="text-muted text-sm mt-1">Cherchez par SIREN, adresse, téléphone ou ville.</p>
        </div>
      </div>
      <form onSubmit={handleSubmit} className="bg-surface p-5 rounded-2xl border border-line space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div><label className="block text-xs font-medium text-muted mb-1">SIREN</label><input type="text" placeholder="9 chiffres" value={form.siren} onChange={e => setForm({ ...form, siren: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-line bg-paper text-ink focus:outline-none focus:ring-2 focus:ring-copper" maxLength="14" /></div>
          <div><label className="block text-xs font-medium text-muted mb-1">Adresse</label><input type="text" placeholder="Rue, numéro…" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-line bg-paper text-ink focus:outline-none focus:ring-2 focus:ring-copper" /></div>
          <div><label className="block text-xs font-medium text-muted mb-1">Téléphone</label><input type="tel" placeholder="0X XX XX XX XX" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-line bg-paper text-ink focus:outline-none focus:ring-2 focus:ring-copper" /></div>
          <div><label className="block text-xs font-medium text-muted mb-1">Ville</label><input type="text" placeholder="Ville" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-line bg-paper text-ink focus:outline-none focus:ring-2 focus:ring-copper" /></div>
        </div>
        <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-copper text-paper font-medium hover:bg-copper-dark transition-colors flex items-center justify-center gap-2 disabled:opacity-50">
          {loading ? <Search className="size-4 animate-spin" /> : <Search className="size-4" />}
          {loading ? "Recherche en cours…" : "Rechercher"}
        </button>
      </form>
      {error && <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm flex items-center gap-2"><AlertCircle className="size-4" />{error}</div>}
      {searched && (
        <div>
          <h3 className="text-lg font-medium text-ink mb-3 flex items-center gap-2"><MapPin className="size-5 text-copper" /> Résultats ({results.length})</h3>
          {loading && <p className="text-muted text-sm italic">Chargement des résultats…</p>}
          {results.length === 0 && !loading && <p className="text-muted text-sm">Aucune entreprise trouvée.</p>}
          {results.map(company => (
            <article key={company.id} className="p-4 rounded-xl border border-line bg-paper hover:bg-copper-soft transition-colors">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1"><h4 className="font-medium text-ink">{company.name || "Sans nom"}</h4>{company.needs_web_service && <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">Besoin web</span>}{!company.has_website && <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-xs font-medium">Pas de site web</span>}</div>
                  <div className="space-y-1 text-sm text-muted">{company.siren && <div className="flex items-center gap-1"><span className="font-mono text-xs">{company.siren}</span></div>}{company.address && <div>{company.address}</div>}{company.postal_code && company.city && <div>{company.postal_code} {company.city}</div>}{company.phone && <div className="flex items-center gap-1"><Phone className="size-3.5 text-copper" />{company.phone}</div>}{company.latitude && company.longitude && <div className="flex items-center gap-1"><MapPin className="size-3.5 text-copper" />{company.latitude.toFixed(4)}, {company.longitude.toFixed(4)}</div>}</div>
                  {company.website_url && <div className="mt-2"><a href={company.website_url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-500 hover:underline"><Globe className="size-3 inline mr-1" /> Voir le site web</a></div>}
                </div>
                <div className="flex gap-2">{!company.has_website && <button onClick={() => markNeedsWebService(company.id)} className="px-3 py-2 rounded-lg bg-amber-50 text-amber-700 text-sm font-medium hover:bg-amber-100 transition-colors">Marquer besoin web</button>}{company.has_website && <span className="px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium"><CheckCircle className="size-3.5 inline mr-1" /> Site OK</span>}</div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
