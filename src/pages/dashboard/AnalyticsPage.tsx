import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, MessageSquare, TrendingUp, Building2 } from "lucide-react";

const AnalyticsPage = () => {
  const { data } = useQuery({
    queryKey: ["analytics-overview"],
    queryFn: async () => {
      const [{ data: businesses }, { data: reviews }] = await Promise.all([
        supabase.from("businesses").select("id, name"),
        supabase.from("reviews").select("star_rating, submitted_at, business_id"),
      ]);
      return { businesses: businesses || [], reviews: reviews || [] };
    },
  });

  const total = data?.reviews.length || 0;
  const avg = total ? data!.reviews.reduce((s, r) => s + r.star_rating, 0) / total : 0;
  const last30 = data?.reviews.filter((r) => new Date(r.submitted_at) > new Date(Date.now() - 30 * 86400000)).length || 0;
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: data?.reviews.filter((r) => r.star_rating === star).length || 0,
  }));
  const maxDist = Math.max(...dist.map((d) => d.count), 1);

  const stats = [
    { icon: MessageSquare, label: "Total reviews", value: total, color: "from-primary to-primary-glow" },
    { icon: Star, label: "Average rating", value: avg ? avg.toFixed(2) : "—", color: "from-gold to-gold-glow" },
    { icon: TrendingUp, label: "Last 30 days", value: last30, color: "from-emerald-500 to-teal-400" },
    { icon: Building2, label: "Businesses", value: data?.businesses.length || 0, color: "from-blue-500 to-cyan-400" },
  ];

  return (
    <div>
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold mb-2">
        Analytics
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-muted-foreground mb-8">
        Overview across all your client businesses
      </motion.p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass rounded-2xl p-5 relative overflow-hidden"
          >
            <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full bg-gradient-to-br ${s.color} opacity-20 blur-2xl`} />
            <s.icon className="w-5 h-5 text-muted-foreground mb-3" />
            <div className={`text-3xl font-bold bg-gradient-to-br ${s.color} bg-clip-text text-transparent`}>{s.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
          </motion.div>
        ))}
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="glass rounded-2xl p-6">
        <h2 className="font-semibold mb-5">Rating distribution</h2>
        <div className="space-y-3">
          {dist.map((d, i) => (
            <div key={d.star} className="flex items-center gap-3">
              <div className="flex items-center gap-1 w-12">
                <span className="text-sm">{d.star}</span>
                <Star className="w-3.5 h-3.5 fill-gold text-gold" />
              </div>
              <div className="flex-1 h-3 bg-secondary rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(d.count / maxDist) * 100}%` }}
                  transition={{ duration: 0.7, delay: 0.5 + i * 0.05 }}
                  className="h-full bg-gradient-gold rounded-full"
                />
              </div>
              <span className="w-12 text-right text-sm text-muted-foreground">{d.count}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default AnalyticsPage;
