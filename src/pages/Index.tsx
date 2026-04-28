import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Sparkles, QrCode, BarChart3, Zap, ArrowRight, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

const Index = () => {
  const { session } = useAuth();

  return (
    <div className="min-h-screen overflow-hidden relative">
      {/* Animated gradient mesh blobs */}
      <div className="fixed inset-0 -z-10">
        <motion.div
          animate={{ x: [0, 60, 0], y: [0, 40, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-primary/30 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -50, 0], y: [0, 60, 0], scale: [1, 1.2, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/2 -right-32 w-[500px] h-[500px] rounded-full bg-primary-glow/25 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, 40, 0], y: [0, -40, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full bg-gold/15 blur-3xl"
        />
      </div>

      {/* Nav */}
      <nav className="relative z-10 px-6 lg:px-12 py-6 flex items-center justify-between">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg">ReviewBoost <span className="gradient-text">AI</span></span>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <Link to={session ? "/dashboard" : "/auth"}>
            <Button className="glow-button text-white border-0">
              {session ? "Open Dashboard" : "Agency Login"}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </motion.div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 px-6 lg:px-12 pt-12 lg:pt-24 pb-20 max-w-6xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm mb-8"
        >
          <Zap className="w-4 h-4 text-gold" />
          <span className="text-muted-foreground">AI-powered Google reviews · for digital agencies</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.7 }}
          className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.05] mb-6"
        >
          Turn every customer<br />
          into a <span className="gradient-text">5-star review</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="text-lg lg:text-xl text-muted-foreground max-w-2xl mx-auto mb-10"
        >
          Generate branded QR codes for your clients. Customers scan, rate, pick from AI-crafted reviews,
          and post straight to Google Maps — in under 30 seconds.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link to={session ? "/dashboard" : "/auth"}>
            <Button size="lg" className="glow-button text-white border-0 h-14 px-8 text-base">
              {session ? "Open your dashboard" : "Start free"}
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-1">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.7 + i * 0.07, type: "spring" }}
              >
                <Star className="w-5 h-5 fill-gold text-gold" />
              </motion.div>
            ))}
            <span className="ml-2 text-sm text-muted-foreground">trusted by agencies</span>
          </div>
        </motion.div>

        {/* Feature cards */}
        <div className="grid md:grid-cols-3 gap-5 mt-24">
          {[
            { icon: QrCode, title: "Branded QR codes", desc: "Every client gets a unique branded QR. Print, share, embed anywhere." },
            { icon: Sparkles, title: "AI-written reviews", desc: "Customers pick from 4 personalised reviews — never stare at a blank textbox again." },
            { icon: BarChart3, title: "Real-time analytics", desc: "Track ratings, distributions, and trends across every business you manage." },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + i * 0.1 }}
              whileHover={{ y: -6 }}
              className="glass rounded-2xl p-6 text-left"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-primary flex items-center justify-center mb-4 shadow-glow">
                <f.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Index;
