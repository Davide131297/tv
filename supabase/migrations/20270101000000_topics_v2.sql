-- Feste Themen-Taxonomie ab 01.01.2027 (siehe docs/plans/themenbereiche-2027.md).
-- Legt nur neue Tabellen an; political_area und tv_show_episode_political_areas
-- bleiben unverändert und enthalten weiterhin alle Folgen bis 31.12.2026.

create table public.political_topic_group (
  id          smallint primary key,
  label       text not null unique,
  color       text not null,
  sort_order  smallint not null
);

create table public.political_topic (
  id          smallint primary key,
  group_id    smallint not null references public.political_topic_group (id),
  label       text not null unique,
  description text not null,
  active      boolean not null default true,
  check (id / 100 = group_id)
);

create index political_topic_group_id_idx on public.political_topic (group_id);

create table public.tv_show_episode_topics (
  id                 bigint generated always as identity primary key,
  show_name          text not null,
  episode_date       date not null check (episode_date >= date '2027-01-01'),
  tv_channel         public.tv_channel,
  topic_id           smallint not null references public.political_topic (id),
  is_primary         boolean not null default false,
  classifier_version text not null,
  created_at         timestamptz not null default now(),
  unique (show_name, episode_date, topic_id)
);

-- Höchstens ein Hauptthema pro Folge
create unique index tv_show_episode_topics_one_primary
  on public.tv_show_episode_topics (show_name, episode_date)
  where is_primary;

create index tv_show_episode_topics_topic_id_idx
  on public.tv_show_episode_topics (topic_id);
create index tv_show_episode_topics_episode_date_idx
  on public.tv_show_episode_topics (episode_date);

insert into public.political_topic_group (id, label, color, sort_order) values
  (1, 'Energie, Klima & Verkehr', '#059669', 1),
  (2, 'Wirtschaft & Arbeit', '#2563eb', 2),
  (3, 'Außen- & Sicherheitspolitik', '#ea580c', 3),
  (4, 'Migration & Integration', '#7c3aed', 4),
  (5, 'Haushalt & Finanzen', '#ca8a04', 5),
  (6, 'Sozialstaat', '#db2777', 6),
  (7, 'Demokratie & Rechtsstaat', '#0891b2', 7),
  (8, 'Medien & Digitales', '#b91c1c', 8),
  (9, 'Gesellschaft & Kultur', '#4d7c0f', 9);

insert into public.political_topic (id, group_id, label, description) values
  (101, 1, 'Klimaschutz & Klimapolitik', 'Klimaziele, CO₂-Preis, Klimaschutzgesetz, Klimaproteste'),
  (102, 1, 'Energiepreise & Versorgung', 'Strom-/Gaspreise, Netze, Atom/Kohle/Erneuerbare, Heizungsgesetz'),
  (103, 1, 'Verkehr & Mobilität', 'Auto/Verbrenner, Bahn, Deutschlandticket, Tempolimit'),
  (201, 2, 'Konjunktur & Industriestandort', 'Rezession, Wachstum, Standort, Bürokratie, Unternehmenskrisen'),
  (202, 2, 'Arbeitsmarkt, Löhne & Fachkräfte', 'Mindestlohn, Arbeitszeit, Streiks, Fachkräftemangel'),
  (203, 2, 'Handel & Zölle', 'Zölle, Handelskonflikte USA/China, Lieferketten'),
  (204, 2, 'Landwirtschaft & Ernährung', 'Bauern, Agrarsubventionen, Lebensmittelpreise'),
  (301, 3, 'Russland & Ukraine', 'Krieg, Waffenlieferungen, Waffenstillstand, Sanktionen'),
  (302, 3, 'Nahost', 'Israel, Gaza, Iran, Region'),
  (303, 3, 'USA & transatlantische Beziehungen', 'US-Regierung, NATO-Verhältnis, US-Politik'),
  (304, 3, 'Europäische Union', 'EU-Politik, EU-Institutionen, EU-Erweiterung'),
  (305, 3, 'Bundeswehr & Wehrpflicht', 'Aufrüstung, Wehrdienst, Verteidigungsausgaben'),
  (401, 4, 'Asyl & Grenzpolitik', 'Asylrecht, Grenzkontrollen, Abschiebungen, GEAS'),
  (402, 4, 'Integration & Staatsbürgerschaft', 'Einbürgerung, Sprache, Arbeitsmarktintegration'),
  (501, 5, 'Schuldenbremse & Bundeshaushalt', 'Haushaltsstreit, Sondervermögen, Schuldenbremse'),
  (502, 5, 'Steuern & Abgaben', 'Steuerreform, Entlastungen, Erbschaft-/Vermögensteuer'),
  (601, 6, 'Rente', 'Rentenniveau, Renteneintritt, Rentenpaket'),
  (602, 6, 'Bürgergeld & Grundsicherung', 'Bürgergeld, Sanktionen, Grundsicherung'),
  (603, 6, 'Gesundheit & Pflege', 'Krankenhausreform, Kassenbeiträge, Pflege'),
  (604, 6, 'Wohnen & Mieten', 'Mietpreise, Wohnungsbau, Mietpreisbremse'),
  (701, 7, 'Parteien, Koalition & Wahlen', 'Regierungsarbeit, Koalitionsstreit, Wahlen, Umfragen'),
  (702, 7, 'Rechtsextremismus, AfD & Brandmauer', 'AfD, Verbotsverfahren, Brandmauer, Extremismus'),
  (703, 7, 'Innere Sicherheit & Kriminalität', 'Terror, Gewalttaten, Polizei, Clan-Kriminalität (nicht Bundeswehr)'),
  (704, 7, 'Justiz & Verfassung', 'Gerichte, BVerfG, Grundrechte, Rechtsstaat'),
  (801, 8, 'Digitalisierung & KI', 'Digitale Verwaltung, KI, Tech-Konzerne'),
  (802, 8, 'Medien, Social Media & Desinformation', 'ÖRR, Plattformen, Fake News, Meinungsfreiheit'),
  (901, 9, 'Bildung & Familie', 'Schule, Kita, Hochschule, Familienpolitik'),
  (902, 9, 'Erinnerungskultur & Antisemitismus', 'NS-Gedenken, Antisemitismus, Geschichtspolitik'),
  (903, 9, 'Gleichstellung & Identität', 'Gender, Diversität, Selbstbestimmung'),
  (904, 9, 'Religion & Werte', 'Kirchen, Islam, gesellschaftliche Werte'),
  (905, 9, 'Sonstiges / Unterhaltung', 'Nicht-politische Sendungsteile, Promi-/Lifestyle-Gäste');

-- Zugriff: Taxonomie nur lesbar. Zuordnungen dürfen zusätzlich angelegt, aber
-- nicht geändert oder gelöscht werden. Das Backend verbindet sich über
-- SUPABASE_ANON_KEY, deshalb braucht auch anon das INSERT-Recht.
alter table public.political_topic_group enable row level security;
alter table public.political_topic enable row level security;
alter table public.tv_show_episode_topics enable row level security;

revoke all on public.political_topic_group, public.political_topic,
  public.tv_show_episode_topics from anon, authenticated;
grant select on public.political_topic_group, public.political_topic,
  public.tv_show_episode_topics to anon, authenticated, chatbot_reader;
grant insert on public.tv_show_episode_topics to anon;
grant all on public.political_topic_group, public.political_topic,
  public.tv_show_episode_topics to service_role;

create policy "Lesen für alle" on public.political_topic_group
  for select to anon, authenticated, chatbot_reader using (true);
create policy "Lesen für alle" on public.political_topic
  for select to anon, authenticated, chatbot_reader using (true);
create policy "Lesen für alle" on public.tv_show_episode_topics
  for select to anon, authenticated, chatbot_reader using (true);
create policy "Crawler legt Zuordnungen an" on public.tv_show_episode_topics
  for insert to anon with check (true);
