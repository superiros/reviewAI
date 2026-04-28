import { motion } from "framer-motion";
import { useOutletContext } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const SettingsPage = () => {
  const { agency } = useOutletContext<any>();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (agency) setName(agency.name);
  }, [agency]);

  const save = async () => {
    if (!agency) return;
    setSaving(true);
    const { error } = await supabase.from("agencies").update({ name }).eq("id", agency.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Saved");
  };

  return (
    <div>
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-bold mb-2">Settings</motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="text-muted-foreground mb-8">Manage your agency</motion.p>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass rounded-2xl p-6 max-w-xl">
        <h2 className="font-semibold mb-4">Agency profile</h2>
        <div className="space-y-4">
          <div>
            <Label>Agency name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5 bg-input/60" />
          </div>
          <div>
            <Label>Owner email</Label>
            <Input value={agency?.owner_email || ""} disabled className="mt-1.5 bg-input/60" />
          </div>
          <Button onClick={save} disabled={saving} className="glow-button text-white border-0">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save changes"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default SettingsPage;
