-- Append-only taxonomy expansion: add 8 muscle groups (11 -> 19) and 8 equipment items (5 -> 13).
INSERT INTO muscle (code) VALUES
  ('lateral-deltoid'),
  ('posterior-deltoid'),
  ('upper-trapezius'),
  ('forearms'),
  ('calves'),
  ('hip-adductors'),
  ('gluteus-medius'),
  ('obliques')
ON CONFLICT (code) DO NOTHING;
--> statement-breakpoint
INSERT INTO muscle_translation (code, locale, label) VALUES
  ('lateral-deltoid', 'en', 'Lateral deltoid'),
  ('lateral-deltoid', 'az', 'Deltayabənzər əzələnin orta hissəsi'),
  ('posterior-deltoid', 'en', 'Posterior deltoid'),
  ('posterior-deltoid', 'az', 'Deltayabənzər əzələnin arxa hissəsi'),
  ('upper-trapezius', 'en', 'Upper trapezius'),
  ('upper-trapezius', 'az', 'Trapesiya əzələsinin üst hissəsi'),
  ('forearms', 'en', 'Forearm flexors and extensors'),
  ('forearms', 'az', 'Ön qol əzələləri'),
  ('calves', 'en', 'Calf muscle group'),
  ('calves', 'az', 'Baldır əzələləri qrupu'),
  ('hip-adductors', 'en', 'Hip adductor group'),
  ('hip-adductors', 'az', 'Budun yaxınlaşdırıcı əzələləri'),
  ('gluteus-medius', 'en', 'Gluteus medius'),
  ('gluteus-medius', 'az', 'Orta sağrı əzələsi'),
  ('obliques', 'en', 'Oblique muscle group'),
  ('obliques', 'az', 'Qarın çəp əzələləri qrupu')
ON CONFLICT (code, locale) DO NOTHING;
--> statement-breakpoint
INSERT INTO equipment (code) VALUES
  ('barbell'),
  ('ez-bar'),
  ('weight-bench'),
  ('squat-rack'),
  ('cable-machine'),
  ('machine'),
  ('smith-machine'),
  ('dip-bars')
ON CONFLICT (code) DO NOTHING;
--> statement-breakpoint
INSERT INTO equipment_translation (code, locale, label) VALUES
  ('barbell', 'en', 'Barbell'),
  ('barbell', 'az', 'Ştanq'),
  ('ez-bar', 'en', 'EZ curl bar'),
  ('ez-bar', 'az', 'EZ-ştanq'),
  ('weight-bench', 'en', 'Weight bench'),
  ('weight-bench', 'az', 'Məşq skamyası'),
  ('squat-rack', 'en', 'Squat rack'),
  ('squat-rack', 'az', 'Ştanq dayağı'),
  ('cable-machine', 'en', 'Cable machine'),
  ('cable-machine', 'az', 'Blok (kabel) trenajoru'),
  ('machine', 'en', 'Strength machine'),
  ('machine', 'az', 'Trenajor'),
  ('smith-machine', 'en', 'Smith machine'),
  ('smith-machine', 'az', 'Smit trenajoru'),
  ('dip-bars', 'en', 'Dip bars'),
  ('dip-bars', 'az', 'Paralel qollar (Brus)')
ON CONFLICT (code, locale) DO NOTHING;
