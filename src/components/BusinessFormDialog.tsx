import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(120),
  category: z.string().trim().min(1, "Category required").max(80),
  address: z.string().max(300).optional(),
  google_place_id: z.string().max(200).optional(),
  google_review_link: z.string().url("Must be a valid URL").or(z.literal("")).optional(),
  primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Hex like #7c3aed"),
  logo_url: z.string().url().or(z.literal("")).optional(),
});

const PRESETS = ["#7c3aed", "#e85d04", "#059669", "#0ea5e9", "#f59e0b", "#ec4899", "#ef4444", "#14b8a6"];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  business?: any;
}

const BusinessFormDialog = ({ open, onOpenChange, business }: Props) => {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: "", category: "", address: "", google_place_id: "",
    google_review_link: "", primary_color: "#7c3aed", logo_url: "",
  });

  useEffect(() => {
    if (business) {
      setForm({
        name: business.name || "",
        category: business.category || "",
        address: business.address || "",
        google_place_id: business.google_place_id || "",
        google_review_link: business.google_review_link || "",
        primary_color: business.primary_color || "#7c3aed",
        logo_url: business.logo_url || "",
      });
    } else {
      setForm({ name: "", category: "", address: "", google_place_id: "", google_review_link: "", primary_color: "#7c3aed", logo_url: "" });
    }
  }, [business, open]);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      const payload = {
        ...parsed.data,
        google_review_link: parsed.data.google_review_link ||
          (parsed.data.google_place_id ? `https://search.google.com/local/writereview?placeid=${parsed.data.google_place_id}` : null),
        logo_url: parsed.data.logo_url || null,
        address: parsed.data.address || null,
        google_place_id: parsed.data.google_place_id || null,
      };
      if (business) {
        const { error } = await supabase.from("businesses").update(payload).eq("id", business.id);
        if (error) throw error;
      } else {
        const { data: agency } = await supabase.from("agencies").select("id").maybeSingle();
        if (!agency) throw new Error("No agency found");
        const { error } = await supabase.from("businesses").insert([{ ...payload, agency_id: agency.id } as any]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["businesses"] });
      toast.success(business ? "Business updated" : "Business added");
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message || "Failed to save"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass border-border max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{business ? "Edit business" : "Add new business"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4 mt-2">
          <div>
            <Label>Business name *</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1.5 bg-input/60" />
          </div>
          <div>
            <Label>Category *</Label>
            <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Restaurant" className="mt-1.5 bg-input/60" />
          </div>
          <div>
            <Label>Address</Label>
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1.5 bg-input/60" />
          </div>
          <div>
            <Label>Google Place ID</Label>
            <Input value={form.google_place_id} onChange={(e) => setForm({ ...form, google_place_id: e.target.value })} placeholder="ChIJ..." className="mt-1.5 bg-input/60" />
            <p className="text-xs text-muted-foreground mt-1">We'll auto-build the review link from this.</p>
          </div>
          <div>
            <Label>Logo URL</Label>
            <Input value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." className="mt-1.5 bg-input/60" />
          </div>
          <div>
            <Label>Brand colour</Label>
            <div className="flex gap-2 mt-1.5 items-center flex-wrap">
              {PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, primary_color: c })}
                  className={`w-8 h-8 rounded-lg transition-all ${form.primary_color === c ? "ring-2 ring-offset-2 ring-offset-background ring-white scale-110" : ""}`}
                  style={{ background: c }}
                />
              ))}
              <Input value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} className="w-28 ml-2 bg-input/60" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={save.isPending} className="flex-1 glow-button text-white border-0">
              {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BusinessFormDialog;
