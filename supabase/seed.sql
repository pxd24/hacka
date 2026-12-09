-- Demo seed. Mirrors src/data/local/seed.ts. All banks and people are fictional.

insert into public.banks (id, name, short_name, primary_color, accent_color, terminology) values
  ('bank-aurora',  'Aurora Valley Bank',    'Aurora',  '#0f3d91', '#2fa4a0', '{"customer": {"en": "customer", "lt": "klientas"}}'),
  ('bank-kestrel', 'Kestrel & Linden Bank', 'Kestrel', '#5b2a86', '#d08c2b', '{"customer": {"en": "client", "lt": "klientas"}}');

insert into public.departments (id, bank_id, specialisation, name) values
  ('aur-ib', 'bank-aurora',  'investment', '{"en": "Investment Analysis", "lt": "Investicijų analizė"}'),
  ('aur-rc', 'bank-aurora',  'risk',       '{"en": "Risk & Compliance", "lt": "Rizika ir atitiktis"}'),
  ('aur-rb', 'bank-aurora',  'retail',     '{"en": "Retail Banking", "lt": "Mažmeninė bankininkystė"}'),
  ('aur-cb', 'bank-aurora',  'corporate',  '{"en": "Corporate Credit", "lt": "Verslo kreditavimas"}'),
  ('kes-wm', 'bank-kestrel', 'investment', '{"en": "Wealth & Markets", "lt": "Turtas ir rinkos"}'),
  ('kes-fc', 'bank-kestrel', 'risk',       '{"en": "Financial Crime", "lt": "Finansiniai nusikaltimai"}'),
  ('kes-br', 'bank-kestrel', 'retail',     '{"en": "Branch Network", "lt": "Skyrių tinklas"}'),
  ('kes-bl', 'bank-kestrel', 'corporate',  '{"en": "Business Lending", "lt": "Verslo paskolos"}');

insert into public.employees (id, bank_id, department_id, full_name, title, role, joined_on) values
  ('emp-aur-01', 'bank-aurora',  'aur-rc', 'Ugnė Petrauskaitė', '{"en": "Junior Compliance Analyst", "lt": "Jaunesnioji atitikties analitikė"}', 'employee', '2026-03-02'),
  ('emp-aur-02', 'bank-aurora',  'aur-ib', 'Mantas Jonaitis',   '{"en": "Junior Investment Analyst", "lt": "Jaunesnysis investicijų analitikas"}', 'employee', '2025-09-15'),
  ('emp-aur-03', 'bank-aurora',  'aur-rb', 'Gabija Vaitkutė',   '{"en": "Customer Advisor", "lt": "Klientų konsultantė"}', 'employee', '2026-01-12'),
  ('emp-aur-04', 'bank-aurora',  'aur-cb', 'Rokas Kazlauskas',  '{"en": "Credit Analyst", "lt": "Kredito analitikas"}', 'employee', '2025-06-30'),
  ('emp-aur-05', 'bank-aurora',  'aur-rc', 'Eglė Žukauskienė',  '{"en": "Head of Compliance Training", "lt": "Atitikties mokymų vadovė"}', 'manager', '2019-04-01'),
  ('emp-kes-01', 'bank-kestrel', 'kes-fc', 'Amelia Hart',       '{"en": "Financial Crime Associate", "lt": "Finansinių nusikaltimų specialistė"}', 'employee', '2026-02-09'),
  ('emp-kes-02', 'bank-kestrel', 'kes-wm', 'Daniel Okafor',     '{"en": "Markets Graduate", "lt": "Rinkų stažuotojas"}', 'employee', '2025-10-06'),
  ('emp-kes-03', 'bank-kestrel', 'kes-br', 'Sofia Lindqvist',   '{"en": "Branch Advisor", "lt": "Skyriaus konsultantė"}', 'employee', '2026-05-19'),
  ('emp-kes-04', 'bank-kestrel', 'kes-bl', 'Tomasz Nowak',      '{"en": "Junior Relationship Manager", "lt": "Jaunesnysis klientų vadybininkas"}', 'employee', '2025-08-25'),
  ('emp-kes-05', 'bank-kestrel', 'kes-bl', 'Helen Brooks',      '{"en": "Learning & Development Lead", "lt": "Mokymų ir ugdymo vadovė"}', 'manager', '2018-11-12');
