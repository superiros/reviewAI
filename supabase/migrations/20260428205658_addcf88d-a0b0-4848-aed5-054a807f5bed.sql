
-- AGENCIES
CREATE TABLE public.agencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  owner_email TEXT NOT NULL,
  owner_user_id UUID NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners view own agency" ON public.agencies
  FOR SELECT TO authenticated USING (owner_user_id = auth.uid());
CREATE POLICY "Owners update own agency" ON public.agencies
  FOR UPDATE TO authenticated USING (owner_user_id = auth.uid());

-- BUSINESSES
CREATE TABLE public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  address TEXT,
  google_place_id TEXT,
  google_review_link TEXT,
  logo_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#7c3aed',
  agency_id UUID NOT NULL REFERENCES public.agencies(id) ON DELETE CASCADE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;

-- Public can view active businesses (needed for /review/:id page)
CREATE POLICY "Public can view active businesses" ON public.businesses
  FOR SELECT USING (is_active = true);

-- Agency owners full control over their businesses
CREATE POLICY "Owners view own businesses" ON public.businesses
  FOR SELECT TO authenticated USING (
    agency_id IN (SELECT id FROM public.agencies WHERE owner_user_id = auth.uid())
  );
CREATE POLICY "Owners insert own businesses" ON public.businesses
  FOR INSERT TO authenticated WITH CHECK (
    agency_id IN (SELECT id FROM public.agencies WHERE owner_user_id = auth.uid())
  );
CREATE POLICY "Owners update own businesses" ON public.businesses
  FOR UPDATE TO authenticated USING (
    agency_id IN (SELECT id FROM public.agencies WHERE owner_user_id = auth.uid())
  );
CREATE POLICY "Owners delete own businesses" ON public.businesses
  FOR DELETE TO authenticated USING (
    agency_id IN (SELECT id FROM public.agencies WHERE owner_user_id = auth.uid())
  );

-- REVIEWS
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  star_rating INTEGER NOT NULL,
  selected_review_text TEXT NOT NULL,
  session_id TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a review (public QR flow)
CREATE POLICY "Anyone can insert reviews" ON public.reviews
  FOR INSERT WITH CHECK (
    star_rating BETWEEN 1 AND 5
    AND length(selected_review_text) BETWEEN 1 AND 2000
    AND business_id IN (SELECT id FROM public.businesses WHERE is_active = true)
  );

-- Agency owners can view reviews for their businesses
CREATE POLICY "Owners view own reviews" ON public.reviews
  FOR SELECT TO authenticated USING (
    business_id IN (
      SELECT b.id FROM public.businesses b
      JOIN public.agencies a ON a.id = b.agency_id
      WHERE a.owner_user_id = auth.uid()
    )
  );

CREATE INDEX idx_businesses_agency ON public.businesses(agency_id);
CREATE INDEX idx_reviews_business ON public.reviews(business_id);
CREATE INDEX idx_reviews_submitted ON public.reviews(submitted_at DESC);

-- Auto-create agency + seed 5 demo businesses on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_agency_id UUID;
BEGIN
  INSERT INTO public.agencies (name, owner_email, owner_user_id)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'agency_name', split_part(NEW.email, '@', 1) || '''s Agency'),
    NEW.email,
    NEW.id
  )
  RETURNING id INTO new_agency_id;

  INSERT INTO public.businesses (name, category, address, google_place_id, google_review_link, primary_color, agency_id) VALUES
    ('The Spice Garden', 'Indian Restaurant', '123 Curry Lane', 'ChIJN1t_tDeuEmsRUsoyG83frY4', 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4', '#e85d04', new_agency_id),
    ('Glow Up Salon', 'Hair & Beauty Salon', '45 Beauty Blvd', 'ChIJN1t_tDeuEmsRUsoyG83frY4', 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4', '#7c3aed', new_agency_id),
    ('FitZone Gym', 'Fitness Center', '88 Strong Street', 'ChIJN1t_tDeuEmsRUsoyG83frY4', 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4', '#059669', new_agency_id),
    ('Smile Dental Clinic', 'Dental Clinic', '12 Health Plaza', 'ChIJN1t_tDeuEmsRUsoyG83frY4', 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4', '#0ea5e9', new_agency_id),
    ('TechFix Hub', 'Electronics Repair', '7 Circuit Road', 'ChIJN1t_tDeuEmsRUsoyG83frY4', 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4', '#f59e0b', new_agency_id);

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
