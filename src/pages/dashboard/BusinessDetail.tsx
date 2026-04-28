import { useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { QRCodeCanvas } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Copy, Share2, Mail, Star, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const BusinessDetail = () => {
  const { id } = useParams();
  const qrRef = useRef<HTMLDivElement>(null);

  const { data: business, isLoading } = useQuery({
    queryKey: ["business", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("businesses").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("business_id", id!)
        .order("submitted_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (isLoading) return <div className="glass rounded-2xl h-64 animate-shimmer" />;
  if (!business) return <div className="text-center py-20"><p className="text-muted-foreground">Business not found</p></div>;

  const reviewUrl = `${window.location.origin}/review/${business.id}`;
  const total = reviews.length;
  const avg = total ? reviews.reduce((s, r) => s + r.star_rating, 0) / total : 0;
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.star_rating === star).length,
    pct: total ? (reviews.filter((r) => r.star_rating === star).length / total) * 100 : 0,
  }));

  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${business.name.replace(/\s+/g, "-")}-qr.png`;
    a.click();
    toast.success("QR downloaded");
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(reviewUrl);
    toast.success("Link copied");
  };

  const shareWhatsapp = () => {
    const msg = encodeURIComponent(`Leave us a Google review: ${reviewUrl}`);
    window.open(`https://wa.me/?text=${msg}`, "_blank");
  };

  const shareEmail = () => {
    const subject = encodeURIComponent(`Leave a review for ${business.name}`);
    const body = encodeURIComponent(`We'd love your feedback! Leave us a quick review: ${reviewUrl}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  return (
    <div>
      <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-2 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to businesses
      </Link>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-6 mb-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold text-white shrink-0" style={{ background: business.primary_color }}>
          {business.logo_url ? <img src={business.logo_url} alt="" className="w-full h-full rounded-2xl object-cover" /> : business.name[0]}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold truncate">{business.name}</h1>
          <p className="text-sm text-muted-foreground">{business.category} {business.address && `· ${business.address}`}</p>
        </div>
      </motion.div>

      {!business.google_review_link && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-2xl p-4 mb-6 flex items-center gap-3 border-l-4 border-gold">
          <AlertTriangle className="w-5 h-5 text-gold shrink-0" />
          <div className="text-sm">
            <p className="font-medium">Add a Google review link</p>
            <p className="text-muted-foreground">Edit this business to set its Google Place ID so reviews redirect properly.</p>
          </div>
        </motion.div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* QR */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="glass rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Review QR Code</h2>
          <div ref={qrRef} className="bg-white rounded-2xl p-6 mx-auto w-fit shadow-card">
            <QRCodeCanvas value={reviewUrl} size={220} level="H" includeMargin={false} fgColor="#0a0a1f" bgColor="#ffffff" />
          </div>
          <div className="flex flex-col gap-2 mt-5">
            <div className="flex gap-2 items-center bg-input/60 rounded-lg p-2 px-3 text-xs">
              <span className="truncate flex-1 text-muted-foreground">{reviewUrl}</span>
              <button onClick={copyLink} className="text-primary hover:text-primary-glow"><Copy className="w-3.5 h-3.5" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Button onClick={downloadQR} variant="secondary" size="sm"><Download className="w-3.5 h-3.5 mr-1.5" />PNG</Button>
              <Button onClick={shareWhatsapp} variant="secondary" size="sm"><Share2 className="w-3.5 h-3.5 mr-1.5" />WhatsApp</Button>
              <Button onClick={shareEmail} variant="secondary" size="sm"><Mail className="w-3.5 h-3.5 mr-1.5" />Email</Button>
            </div>
          </div>
        </motion.div>

        {/* Analytics */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }} className="glass rounded-2xl p-6">
          <h2 className="font-semibold mb-4">Analytics</h2>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <div className="text-3xl font-bold gradient-text">{total}</div>
              <div className="text-xs text-muted-foreground mt-1">Total reviews</div>
            </div>
            <div>
              <div className="text-3xl font-bold gradient-text-gold flex items-center gap-1">
                {avg ? avg.toFixed(1) : "—"} <Star className="w-5 h-5 fill-gold text-gold" />
              </div>
              <div className="text-xs text-muted-foreground mt-1">Average rating</div>
            </div>
          </div>
          <div className="space-y-2">
            {dist.map((d) => (
              <div key={d.star} className="flex items-center gap-2 text-sm">
                <span className="w-4 text-muted-foreground">{d.star}</span>
                <Star className="w-3 h-3 fill-gold text-gold" />
                <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${d.pct}%` }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="h-full bg-gradient-gold rounded-full"
                  />
                </div>
                <span className="w-8 text-right text-xs text-muted-foreground">{d.count}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Recent reviews */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass rounded-2xl p-6">
        <h2 className="font-semibold mb-4">Recent reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">No reviews yet. Share your QR code to start collecting!</p>
        ) : (
          <div className="space-y-3">
            {reviews.slice(0, 10).map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="bg-surface-elevated/50 rounded-xl p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex">
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} className={`w-3.5 h-3.5 ${idx < r.star_rating ? "fill-gold text-gold" : "text-muted-foreground/30"}`} />
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">{format(new Date(r.submitted_at), "d MMM, HH:mm")}</span>
                </div>
                <p className="text-sm leading-relaxed">{r.selected_review_text}</p>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default BusinessDetail;
