import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Plus, Search, Star, QrCode, Pencil, Building2 } from "lucide-react";
import BusinessFormDialog from "@/components/BusinessFormDialog";
import { toast } from "sonner";

interface Business {
  id: string;
  name: string;
  category: string;
  logo_url: string | null;
  primary_color: string;
  is_active: boolean;
}

const BusinessesPage = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: businesses = [], isLoading } = useQuery({
    queryKey: ["businesses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: reviewStats = {} } = useQuery({
    queryKey: ["review-stats"],
    queryFn: async () => {
      const { data } = await supabase.from("reviews").select("business_id, star_rating");
      const stats: Record<string, { count: number; avg: number }> = {};
      data?.forEach((r) => {
        if (!stats[r.business_id]) stats[r.business_id] = { count: 0, avg: 0 };
        stats[r.business_id].count++;
        stats[r.business_id].avg += r.star_rating;
      });
      Object.keys(stats).forEach((k) => {
        stats[k].avg = stats[k].count ? stats[k].avg / stats[k].count : 0;
      });
      return stats;
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("businesses").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["businesses"] });
      toast.success("Updated");
    },
  });

  const categories = useMemo(() => {
    const set = new Set(businesses.map((b: Business) => b.category));
    return ["all", ...Array.from(set)];
  }, [businesses]);

  const filtered = businesses.filter((b: Business) => {
    const matchesSearch = b.name.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === "all" || b.category === category;
    return matchesSearch && matchesCat;
  });

  return (
    <div>
      <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold">
            Businesses
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-muted-foreground mt-1">
            Manage your client businesses and review collection
          </motion.p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="glow-button text-white border-0">
          <Plus className="w-4 h-4 mr-2" /> Add business
        </Button>
      </div>

      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search businesses..." className="pl-9 bg-input/60 border-border" />
        </div>
        <div className="flex gap-2 overflow-x-auto">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-all ${
                category === c ? "bg-primary text-primary-foreground shadow-glow" : "glass text-muted-foreground hover:text-foreground"
              }`}
            >
              {c === "all" ? "All" : c}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass rounded-2xl h-52 animate-shimmer" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-12 text-center">
          <Building2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-1">No businesses yet</h3>
          <p className="text-muted-foreground text-sm mb-6">Add your first client to start collecting reviews</p>
          <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="glow-button text-white border-0">
            <Plus className="w-4 h-4 mr-2" /> Add business
          </Button>
        </motion.div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence>
            {filtered.map((b: Business, i: number) => {
              const stats = reviewStats[b.id] || { count: 0, avg: 0 };
              return (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }}
                  whileHover={{ y: -4 }}
                  className="glass rounded-2xl p-5 group relative overflow-hidden"
                >
                  <div
                    className="absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-20 blur-2xl"
                    style={{ background: b.primary_color }}
                  />
                  <div className="flex items-start gap-3 mb-4 relative">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white shrink-0"
                      style={{ background: b.primary_color }}
                    >
                      {b.logo_url ? (
                        <img src={b.logo_url} alt="" className="w-full h-full rounded-xl object-cover" />
                      ) : (
                        b.name[0]
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{b.name}</h3>
                      <p className="text-xs text-muted-foreground truncate">{b.category}</p>
                    </div>
                    <Switch
                      checked={b.is_active}
                      onCheckedChange={(v) => toggleActive.mutate({ id: b.id, is_active: v })}
                    />
                  </div>

                  <div className="flex items-center gap-4 mb-5 relative">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-gold text-gold" />
                      <span className="text-sm font-semibold">{stats.avg ? stats.avg.toFixed(1) : "—"}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {stats.count} {stats.count === 1 ? "review" : "reviews"}
                    </div>
                  </div>

                  <div className="flex gap-2 relative">
                    <Link to={`/dashboard/business/${b.id}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full">
                        <QrCode className="w-3.5 h-3.5 mr-1.5" /> View QR
                      </Button>
                    </Link>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => { setEditing(b); setDialogOpen(true); }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <BusinessFormDialog open={dialogOpen} onOpenChange={setDialogOpen} business={editing} />
    </div>
  );
};

export default BusinessesPage;
