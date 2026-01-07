# PRD — CRM Platform op basis van Atomic CRM

## 1. Doel & positionering

### 1.1 Doel

Het CRM is bedoeld als **centrale database en werkplatform** voor:

* het verzamelen van kandidaten (leads),
* het verrijken van kandidaatdata via telefonische teams,
* het gecontroleerd delen van (geredacteerde) kandidaten met uitzendbureaus,
* het ondersteunen van matching tussen vacatures en kandidaten,
* het beheren van commerciële deals met uitzendbureaus.

Het platform is **geen ATS** en **geen payroll/backoffice-systeem**.

### 1.2 Levensduur & schaal

* Verwachte levensduur: **minimaal 3–5 jaar**
* Schaalbaar naar:

  * tienduizenden kandidaten
  * meerdere uitzendbureaus
  * meerdere belteams
* Ontworpen om later te kunnen migreren naar zwaardere infra indien nodig

---

## 2. Basisplatform: Atomic CRM

### 2.1 Wat Atomic CRM levert (out-of-the-box)

Atomic CRM wordt gebruikt als **fundamentele CRM-laag** en levert:

* Contactbeheer (basis)
* Deals & pipelines (Kanban)
* Activiteiten & notities
* Supabase-auth integratie
* PostgreSQL-datamodel
* React Admin UI
* API-toegang via Supabase

### 2.2 Wat Atomic CRM **niet** standaard levert (en wat wij toevoegen)

Atomic CRM wordt uitgebreid met:

* Kandidaten-specifiek datamodel
* Branches / beroepen / tags taxonomie
* Redactie & unlock-mechanisme
* Uitzendbureau-rollen
* Vacature-objecten
* Matching-logica
* Uitgebreide activity tracking
* AVG-functionaliteit (soft/hard delete, export)
* n8n-integraties

Atomic CRM wordt **niet zwaar geforkt**, maar:

* uitgebreid via extra tabellen,
* custom views,
* Supabase RLS,
* optioneel kleine UI-extensies.

---

## 3. Datamodel (kern)

### 3.1 Hoofdentiteiten

#### Candidate

Doel: werkzoekende / lead

Belangrijkste velden:

* id (uuid)
* first_name
* last_name
* email
* phone
* location_country
* location_region
* linkedin_url
* availability
* rate_indication
* source
* created_at
* updated_at
* deleted_at (soft delete)

Relaties:

* many-to-many → branches
* many-to-many → professions
* many-to-many → tags
* many-to-many → statuses
* one-to-many → activities

---

#### Company

Gebruik voor:

* uitzendbureaus
* partners
* interne organisatie (Internet Nederland)

Velden:

* id
* name
* company_type (`agency`, `partner`, `internal`)
* allowed_branches
* allowed_professions
* created_at

---

#### Vacancy

Vacatures aangemaakt door uitzendbureaus.

Velden:

* id
* company_id
* title
* branch
* profession
* location
* required_count
* start_date
* end_date
* status (`open`, `paused`, `closed`)
* created_at

---

#### Deal

Commerciële overeenkomst met uitzendbureau.

Velden:

* id
* company_id
* pipeline_stage
* order_number
* hourly_rate
* hours_per_week
* start_date
* end_date
* invoice_reference
* payment_status
* created_at

---

#### Activity

Universele logregel (audit + tracking).

Velden:

* id
* entity_type (`candidate`, `vacancy`, `deal`)
* entity_id
* activity_type (`call`, `email`, `note`, `status_change`)
* summary
* metadata (jsonb)
* created_by
* created_at

---

### 3.2 Redactie & sharing

#### CandidateVisibility

* candidate_id
* company_id
* visibility_level (`redacted`, `shared`)
* unlocked_at
* unlocked_by

**Redacted view betekent:**

* naam geanonimiseerd
* geen e-mail
* geen telefoon
* geen LinkedIn

---

## 4. Rollen & rechten (Supabase RLS)

### Rollen

* **Admin**
* **Internal Recruiter**
* **Call Agent**
* **Agency User**
* **Read-only**

### Kernprincipes

* Alles wordt afgedwongen via **Supabase Row Level Security**
* Geen data filtering alleen in frontend

Voorbeelden:

* Agency users:

  * zien alleen kandidaten:

    * in hun branches
    * OF expliciet gedeeld
  * standaard redacted
* Call agents:

  * mogen kandidaten verrijken
  * geen unlock-rechten
* Admin:

  * alles
  * taxonomiebeheer
  * unlocks

---

## 5. Segmentatie & matching

### 5.1 Segmentatie (MVP)

* UI-gebaseerde filters:

  * branch
  * profession
  * status
  * tags
  * last_contacted
* Resultaat:

  * lijst
  * export CSV
  * actie-trigger (via n8n)

### 5.2 Matching (MVP)

Rule-based:

* branch match
* profession match
* locatie match
* beschikbaarheid

Output:

* advieslijst kandidaten per vacature
* handmatige selectie

### 5.3 Matching (future)

AI-ondersteund:

* embeddings (pgvector)
* scoring
* automatische taak of notificatie

---

## 6. Communicatie & logging

### Telefonie

* Handmatig loggen:

  * belpoging
  * resultaat
  * notitie
* Alles → Activity table

### E-mail

Opties:

* direct via CRM (SMTP)
* of via Brevo + n8n

Alle mails:

* worden gelogd in Activity
* zichtbaar per kandidaat

---

## 7. Hosting & infrastructuur

### 7.1 Overzicht keuzes

| Component      | Keuze                      |
| -------------- | -------------------------- |
| Database       | Supabase Cloud (EU)        |
| Auth           | Supabase Auth              |
| Storage        | Supabase Storage           |
| CRM App        | Atomic CRM                 |
| Automatisering | n8n                        |
| E-mail         | Brevo (optioneel)          |
| Hosting CRM    | VPS (Docker) **of** Vercel |
| Environments   | dev / staging / prod       |

---

### 7.2 Serververeisten (Atomic CRM)

#### Minimum (startfase)

* 2 vCPU
* 4 GB RAM
* 40 GB SSD
* Docker + Docker Compose

#### Aanbevolen (productie)

* 4 vCPU
* 8 GB RAM
* 80 GB SSD
* Dagelijkse snapshots

Geschikte providers:

* Hetzner
* Hostkey
* Scaleway

---

### 7.3 Supabase Cloud

* EU-region
* Backups aan
* Point-in-time recovery (indien budget)

---

## 8. Infra diagram (logisch)

```
[ Users ]
   |
   |  HTTPS
   v
[ Atomic CRM Frontend ]
   |
   | Supabase JS Client
   v
[ Supabase Cloud ]
   |-- Auth
   |-- PostgreSQL
   |-- Storage
   |-- RLS
   |
   +--> Webhooks
           |
           v
        [ n8n ]
           |
           +--> Brevo (email)
           +--> toekomstige AI services
```

---

## 9. Infra diagram (deployment)

```
┌────────────────────────────┐
│         Internet           │
└────────────┬───────────────┘
             │
      HTTPS / TLS
             │
┌────────────▼───────────────┐
│        VPS / Vercel        │
│  Atomic CRM (Docker/App)   │
└────────────┬───────────────┘
             │
      Supabase SDK
             │
┌────────────▼───────────────┐
│       Supabase Cloud       │
│  - Auth                    │
│  - Postgres                │
│  - Storage                 │
│  - RLS                     │
└────────────┬───────────────┘
             │
       Webhooks
             │
┌────────────▼───────────────┐
│            n8n             │
│  - Matching flows          │
│  - Email flows             │
│  - AI hooks (later)        │
└────────────────────────────┘
```

---

## 10. Implementatie roadmap

### Fase 1 — MVP (4–6 weken)

* Atomic CRM deploy
* Supabase schema
* Kandidaten + bedrijven
* Segmentatie
* Redactie + RLS
* Basis pipelines
* Handmatige logging

### Fase 2 — v1

* Vacatures
* Rule-based matching
* Agency dashboards
* E-mail logging
* Exports

### Fase 3 — v2

* AI matching
* Automatische acties
* Audit trail
* Performance optimalisaties
