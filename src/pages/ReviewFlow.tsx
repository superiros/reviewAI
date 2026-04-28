import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, Loader2, Sparkles, Check, ExternalLink, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const fallback = (name: string, rating: number) => {
  if (rating >= 4) return [
    `Fantastic experience at ${name}! Highly recommend.`,
    `${name} exceeded my expectations. Will be back.`,
    `Top-quality service from start to finish at ${name}.`,
    `Five stars for ${name} — great team, great vibe.`,
  ];
  if (rating === 3) return [
    `Decent visit to ${name}. Solid but room to improve.`,
    `${name} was okay overall. Nothing remarkable.`,
    `Average experience at ${name}. Would consider returning.`,
    `Mixed feelings about ${name}, but not bad.`,
  ];
  return [
    `Visit to ${name} didn't quite meet expectations.`,
    `${name} has potential but needs improvement.`,
    `Below-average experience at ${name} this time.`,
    `Wanted to love ${name} but came away disappointed.`,
  ];
};

const ReviewFlow = () => {
  const { businessId } = useParams();
  const [step, setStep] = useState(1);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [reviews, setReviews] = useState<string[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [posting, setPosting] = useState(false);

  const { data: business, isLoading } = useQuery({
    queryKey: ["public-business", businessId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("businesses")
        .select("*")
        .eq("id", businessId!)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!businessId,
  });

  // Auto-advance from rating to AI step
  useEffect(() => {
    if (rating > 0 && step === 2) {
      const t = setTimeout(() => setStep(3), 800);
      return () => clearTimeout(t);
    }
  }, [rating, step]);

  // Fetch AI reviews when entering step 3
  useEffect(() => {
    if (step !== 3 || !business || reviews.length > 0) return;
    setLoadingReviews(true);
    supabase.functions
      .invoke("generate-reviews", {
        body: { businessName: business.name, businessCategory: business.category, starRating: rating },
      })
      .then(({ data, error }) => {
        if (error || !data?.reviews) {
          setReviews(fallback(business.name, rating));
        } else {
          setReviews(data.reviews);
          if (data.fallback) {
            console.warn("Using fallback reviews:", data.reason);
          }
        }
      })
      .catch(() => setReviews(fallback(business.name, rating)))
      .finally(() => setLoadingReviews(false));
  }, [step, business, rating, reviews.length]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 text-center">
        <div>
          <h1 className="text-2xl font-bold mb-2">Business not found</h1>
          <p className="text-muted-foreground">This review link may be inactive.</p>
        </div>
      </div>
    );
  }

  const brand = business.primary_color || "#7c3aed";
  const finalText = showCustom ? custom : selected;

  const handlePost = async () => {
    if (!finalText) return;
    setPosting(true);
    try {
      const sessionId = crypto.randomUUID();
      const { error } = await supabase.from("reviews").insert([{
        business_id: business.id,
        star_rating: rating,
        selected_review_text: finalText,
        session_id: sessionId,
      }]);
      if (error) throw error;
      try { await navigator.clipboard.writeText(finalText); } catch {}
      toast.success("Review copied! Redirecting to Google Maps...");
      setTimeout(() => {
        const url = business.google_review_link ||
          (business.google_place_id ? `https://search.google.com/local/writereview?placeid=${business.google_place_id}` : null);
        if (url) window.open(url, "_blank");
        else toast.error("No Google review link configured");
      }, 1500);
    } catch (e) {
      toast.error("Failed to save review");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center px-4 py-8 relative"
      style={{
        background: `radial-gradient(ellipse at top, ${brand}40, transparent 60%), linear-gradient(180deg, hsl(240 47% 7%), hsl(245 50% 10%))`,
      }}
    >
      {/* Progress dots */}
      <div className="flex gap-2 mb-6 mt-2">
        {[1, 2, 3, 4].map((s) => (
          <motion.div
            key={s}
            animate={{ width: s === step ? 24 : 8, opacity: s <= step ? 1 : 0.3 }}
            className="h-2 rounded-full"
            style={{ background: s <= step ? brand : "#fff" }}
          />
        ))}
      </div>

      <div className="w-full max-w-[480px] flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {/* STEP 1 — Welcome */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="glass-light rounded-3xl p-8 text-center text-slate-900 shadow-2xl"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.2 }}
                className="w-24 h-24 rounded-3xl mx-auto mb-6 flex items-center justify-center text-4xl font-bold text-white shadow-lg"
                style={{ background: brand }}
              >
                {business.logo_url ? (
                  <img src={business.logo_url} alt="" className="w-full h-full rounded-3xl object-cover" />
                ) : (
                  business.name[0]
                )}
              </motion.div>
              <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="text-2xl font-bold">
                {business.name}
              </motion.h1>
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="text-sm text-slate-500 mt-1">
                {business.category}
              </motion.p>
              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }} className="text-lg mt-6 text-slate-700">
                How was your experience at <span className="font-semibold">{business.name}</span>?
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="mt-8">
                <Button
                  onClick={() => setStep(2)}
                  className="w-full h-14 text-base text-white border-0 rounded-2xl font-semibold animate-pulse-glow"
                  style={{ background: `linear-gradient(135deg, ${brand}, ${brand}dd)` }}
                >
                  Leave a review →
                </Button>
              </motion.div>
            </motion.div>
          )}

          {/* STEP 2 — Stars */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="glass-light rounded-3xl p-8 text-center text-slate-900 shadow-2xl"
            >
              <h2 className="text-xl font-bold">How many stars would you give us?</h2>
              <p className="text-sm text-slate-500 mt-1 mb-8">Tap a star to rate</p>
              <div className="flex justify-center gap-1 mb-4">
                {[1, 2, 3, 4, 5].map((n) => {
                  const filled = n <= (hover || rating);
                  return (
                    <motion.button
                      key={n}
                      whileTap={{ scale: 0.85 }}
                      onMouseEnter={() => setHover(n)}
                      onMouseLeave={() => setHover(0)}
                      onClick={() => setRating(n)}
                      className="p-2 touch-manipulation"
                      style={{ minWidth: 60, minHeight: 60 }}
                    >
                      <motion.div
                        animate={rating === n ? { scale: [1, 1.3, 1] } : {}}
                        transition={{ duration: 0.4, type: "spring" }}
                      >
                        <Star
                          className={`w-12 h-12 transition-all ${filled ? "drop-shadow-lg" : ""}`}
                          style={{
                            fill: filled ? "url(#gold-grad)" : "transparent",
                            stroke: filled ? "#f59e0b" : "#cbd5e1",
                            strokeWidth: 1.5,
                          }}
                        />
                      </motion.div>
                    </motion.button>
                  );
                })}
                <svg width="0" height="0">
                  <defs>
                    <linearGradient id="gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#f59e0b" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              {rating > 0 && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm text-slate-600">
                  {rating === 5 ? "Outstanding! 🌟" : rating === 4 ? "Great!" : rating === 3 ? "Thanks for being honest" : "We'll do better"}
                </motion.p>
              )}
            </motion.div>
          )}

          {/* STEP 3 — AI reviews */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="glass-light rounded-3xl p-6 text-slate-900 shadow-2xl"
            >
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4" style={{ color: brand }} />
                <h2 className="font-bold">Pick a review</h2>
              </div>
              <p className="text-xs text-slate-500 mb-5">Tap to select, or write your own</p>

              {loadingReviews ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 text-center mb-4">Our AI is crafting personalised reviews for you...</p>
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-20 rounded-xl bg-slate-100 animate-shimmer" />
                  ))}
                </div>
              ) : showCustom ? (
                <div>
                  <Textarea
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    placeholder="Write your review..."
                    rows={5}
                    className="bg-white border-slate-200 text-slate-900"
                    maxLength={1000}
                  />
                  <div className="flex justify-between text-xs text-slate-400 mt-1">
                    <button onClick={() => { setShowCustom(false); setCustom(""); }} className="text-slate-600 hover:text-slate-900">← Back to suggestions</button>
                    <span>{custom.length}/1000</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {reviews.map((r, i) => (
                      <motion.button
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelected(r)}
                        className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                          selected === r ? "bg-white shadow-md" : "bg-slate-50 border-transparent hover:bg-white"
                        }`}
                        style={selected === r ? { borderColor: brand } : {}}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm leading-relaxed flex-1">{r}</p>
                          {selected === r && (
                            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ background: brand }}>
                              <Check className="w-3 h-3 text-white" />
                            </motion.div>
                          )}
                        </div>
                        <span className="text-xs text-slate-400 mt-2 inline-block">{r.length} chars</span>
                      </motion.button>
                    ))}
                  </div>
                  <button
                    onClick={() => { setShowCustom(true); setSelected(null); }}
                    className="w-full mt-4 text-sm flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900 py-2"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Write my own
                  </button>
                </>
              )}

              <Button
                disabled={!finalText || (showCustom && custom.trim().length < 5)}
                onClick={() => setStep(4)}
                className="w-full mt-5 h-12 text-white border-0 rounded-xl font-semibold disabled:opacity-40"
                style={{ background: `linear-gradient(135deg, ${brand}, ${brand}dd)` }}
              >
                Continue →
              </Button>
            </motion.div>
          )}

          {/* STEP 4 — Confirm */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4 }}
              className="glass-light rounded-3xl p-6 text-slate-900 shadow-2xl"
            >
              <h2 className="font-bold text-lg mb-1">Ready to post?</h2>
              <p className="text-sm text-slate-500 mb-5">We'll copy your review and open Google Maps</p>
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5" style={{ fill: i < rating ? "#f59e0b" : "transparent", stroke: i < rating ? "#f59e0b" : "#cbd5e1" }} />
                ))}
              </div>
              <div className="bg-slate-50 rounded-xl p-4 mb-6">
                <p className="text-sm leading-relaxed text-slate-800">{finalText}</p>
              </div>
              <Button
                onClick={handlePost}
                disabled={posting}
                className="w-full h-14 text-base text-white border-0 rounded-2xl font-semibold animate-pulse-glow"
                style={{ background: `linear-gradient(135deg, ${brand}, ${brand}dd)` }}
              >
                {posting ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Post to Google Maps <ExternalLink className="w-4 h-4 ml-2" /></>}
              </Button>
              <button onClick={() => setStep(3)} className="w-full text-sm text-slate-500 hover:text-slate-700 mt-3">← Edit review</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="text-xs text-white/40 mt-8">Powered by ReviewBoost AI</p>
    </div>
  );
};

export default ReviewFlow;
