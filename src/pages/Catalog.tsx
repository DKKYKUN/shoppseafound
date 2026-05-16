import { useMemo, useState, useEffect } from "react";
import { Search } from "lucide-react";
import { FishCard, FishCardSkeleton } from "@/components/seafound/FishCard";
import { categories, Fish, Fisherman } from "@/data/mockData";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

const Catalog = () => {
  const [fish, setFish] = useState<Fish[]>([]);
  const [fishermen, setFishermen] = useState<Fisherman[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<typeof categories[number]>("Semua");
  const [loading, setLoading] = useState(true);
  useScrollReveal();

  useEffect(() => {
    let active = true;
    (async () => {
      const [fishRes, fishermenRes] = await Promise.all([
        supabase.from("fish").select("*").order("created_at", { ascending: false }),
        supabase.from("fishermen").select("*"),
      ]);
      if (!active) return;
      if (fishRes.error) toast.error("Gagal memuat ikan: " + fishRes.error.message);
      if (fishermenRes.error) console.warn("fishermen:", fishermenRes.error.message);
      const mapped = (fishRes.data || []).map((f: any) => ({
        ...f,
        fishermanId: f.fisherman_id ?? f.fishermanId,
      })) as Fish[];
      setFish(mapped);
      setFishermen((fishermenRes.data || []) as Fisherman[]);
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return fish.filter(f => {
      const matchCat = cat === "Semua" || f.category === cat;
      if (!term) return matchCat;
      const hay = `${f.name ?? ""} ${f.category ?? ""} ${(f as any).description ?? ""}`.toLowerCase();
      return matchCat && hay.includes(term);
    });
  }, [fish, q, cat]);

  return (
    <section className="pt-32 pb-12 container mx-auto px-4">
      <div className="text-center max-w-2xl mx-auto animate-fade-in-up">
        <h1 className="font-display font-bold text-4xl md:text-5xl text-navy">Hasil Tangkapan <span className="text-gradient">Terbaru</span></h1>
        <p className="text-muted-foreground mt-3">Katalog hasil laut segar langsung dari pelabuhan ke meja Anda.</p>
      </div>

      <div className="mt-10 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Cari ikan, udang, cumi..."
            className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-border focus:border-turquoise focus:ring-2 focus:ring-turquoise/30 outline-none text-sm"/>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map(c => (
            <button key={c} onClick={() => setCat(c)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
                cat === c ? "bg-navy text-white" : "bg-white border border-border text-muted-foreground hover:border-turquoise"
              }`}>{c}</button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <FishCardSkeleton key={i}/>)
          : filtered.length === 0
          ? <p className="col-span-full text-center text-muted-foreground py-16">Tidak ada hasil untuk pencarian ini.</p>
          : filtered.map((f, i) => (
              <FishCard key={f.id} fish={f} fisherman={fishermen.find(x => x.id === f.fishermanId)} idx={i}/>
            ))
        }
      </div>
    </section>
  );
};
export default Catalog;
