# LAW-SPEC — `no-barnehage` (Norway Barnehage Foreldrebetaling 2026)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `no-barnehage`
- **Primary Model / Region**: `M14` (Childcare & Kindergarten Fee Calculator) · `NO` (`timeZone`: `Europe/Oslo`)
- **Active Law Window**: `2026-01-01` to `2026-12-31` (`reviewDue`: `2027-08-01`) — spans two enacted kindergarten-year sub-windows within calendar year 2026: `no-barnehage-2026-p1` (`2026-01-01`–`2026-07-31`, under Barnehageåret 2025/2026) and `no-barnehage-2026-p2` (`2026-08-01`–`2026-12-31`, under Barnehageåret 2026/2027).
- **R0 Status**: `R0-VERIFIED`（Codex R0 獨立雙核通過 · Session: `01a2c718-558c-7312-a2db-d37c38a8973d` · Checked At: `2026-12-30`）
- **Rule pin**:
  - `no-barnehage-2026-p1` (`2026-01-01`–`2026-07-31`): Makspris `1,200` / `700` / `0` NOK/mo (11-month statutory annual cap basis `13,200` / `7,700` / `0` NOK/yr), 6% household income cap, Søskenmoderasjon `0% / 30% / 100%`, Gratis kjernetid 20h/wk threshold `< 669,050 NOK`.
  - `no-barnehage-2026-p2` (`2026-08-01`–`2026-12-31`): Makspris `1,200` / `700` / `0` NOK/mo (11-month statutory annual cap basis `13,200` / `7,700` / `0` NOK/yr), 6% household income cap, Søskenmoderasjon `0% / 30% / 100%`, Gratis kjernetid 20h/wk threshold `< 692,465 NOK`.
  - Out-of-window dates (before `2026-01-01` or after `2026-12-31`, including `2027-08-01` enacted-future `makspris` `1,000 / 500 NOK` and `gratis kjernetid` `718,780 NOK`) MUST be rejected (`out-of-window`); never apply `2027-08-01` parameters to 2026 dates.
- **Review**: Verified against primary Norwegian statutory regulation (*Forskrift om foreldrebetaling i barnehager*, `FOR-2005-12-16-1478`, §§ 1, 2, 3a, 3b, 3c, 3d), Stortinget 2025/2026 budget resolutions, Utdanningsdirektoratet (`udir.no`), and Regjeringen (*Statsbudsjettet 2026*). 11-installment billing schedule, linear pro-rata part-time + `gratis kjernetid` estimation, `HALF_UP` integer NOK rounding, and `kostpenger` defaults are explicitly labeled as product assumptions.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Lovdata — *Forskrift om foreldrebetaling i barnehager* (`FOR-2005-12-16-1478`, §§ 1, 2, 3a, 3b, 3c, 3d) | `2006-01-01` – present (amended) | `in-force` | `https://lovdata.no/dokument/SF/forskrift/2005-12-16-1478` |
| S2 | Utdanningsdirektoratet (Udir) — *Foreldrebetaling for barnehageplass og moderasjonsordninger* (Makspris `1,200 / 700 / 0` NOK, 6% rule, søskenmoderasjon, gratis kjernetid `669,050` / `692,465` NOK) | `2025-08-01` – `2027-07-31` | `in-force` | `https://www.udir.no/regelverk-og-tilsyn/barnehage/foreldrebetaling/` |
| S3 | Stortinget — *Revidert nasjonalbudsjett 2025 (Innst. 540 S (2024–2025))* reducing makspris to `1,200 / 700` NOK from `2025-08-01` & *Statsbudsjettet 2026 (Innst. 2 S / Prop. 1 S (2025–2026))* continuing `1,200 / 700 / 0` NOK makspris and setting `692,465` NOK gratis kjernetid from `2026-08-01` | `2025-08-01` – `2027-07-31` | `in-force` | `https://www.stortinget.no/no/Saker-og-publikasjoner/Publikasjoner/Innstillinger/Stortinget/2024-2025/inns-202425-540s/` · `https://www.stortinget.no/no/Saker-og-publikasjoner/Saker/Sak/?p=104677` |
| S4 | Regjeringen (Kunnskapsdepartementet) — *Foreldrebetaling i barnehage* & *Statsbudsjettet 2026* | `2026-01-01` – `2027-07-31` | `in-force` | `https://www.regjeringen.no/no/tema/utdanning/barnehage/innsikt/foreldrebetaling/id2008982/` |
| S5 | Utdanningsdirektoratet (Udir) / Stortinget — Scheduled `2027-08-01` reform (`makspris` `1,000 / 500` NOK/mo and `gratis kjernetid` threshold `718,780` NOK) | `2027-08-01` – | `enacted-future`（**禁止提前套用於現行年度**） | `https://www.udir.no/regelverk-og-tilsyn/barnehage/foreldrebetaling/` |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds

#### A. National Maximum Tuition Fee (`Makspris`, Forskrift § 1 & Stortinget Budget Resolutions)
Applies to a full-time place (`heldagstilbud`, contracted weekly attendance `≥ 41 hours/week`). Under Forskrift § 1, the statutory annual cap is **11 monthly makspris units per year** (reflecting 11 payment months / 1 payment-free month; municipalities that instead bill 12 installments must still stay within the exact same annual cap).

| Municipality Zone (`SSB Sentralitetsindeks`) | Monthly `Makspris` (11-mo basis, NOK) | Statutory Annual Cap (`11 × Monthly`, NOK) | 6% Cap Income Crossover (`Annual Cap / 0.06`, NOK) | Effective Window |
|---|---:|---:|---:|---|
| **Standard municipalities** (Sentralitetssone 1–4) | `1,200` | `13,200` | `220,000` | `2025-08-01` – `2027-07-31` |
| **Least central rural municipalities** (Sentralitetssone 5–6) | `700` | `7,700` | `128,333` (`128,333.33`) | `2025-08-01` – `2027-07-31` |
| **Tiltakssonen i Finnmark og Nord-Troms** (Action Zone) | `0` (Free) | `0` | N/A (Always free) | `2023-08-01` – `2027-07-31` |

#### B. Reduced Parental Payment (`Redusert foreldrebetaling`, Forskrift § 3b — 6% Rule)
- **Statutory Rate**: Maximum **6%** (`0.06`) of combined household taxable personal income (*personinntekt* under Skatteloven kap. 12) and taxable capital income (*kapitalinntekt*) for the 1st child's full-time place, measured against the 11-month statutory annual cap (`monthlyCap6Pct = householdIncome × 0.06 / 11`), capped at the applicable zone `makspris`.
- **Binding condition**: Applies whenever `householdIncome × 0.06 < annualZoneCap` (i.e., `householdIncome < 220,000 NOK` in Zone 1–4; `householdIncome < 128,333.33 NOK` in Zone 5–6).

#### C. Free Core Time (`Gratis kjernetid`, Forskrift § 3c — 20 Hours/Week)
- **Benefit**: **20 hours/week** free attendance regardless of whether the child holds a full-time or part-time place.
- **Statutory Age / Cohort Eligibility (§ 3c)**: Applies from **August 1 of the calendar year in which the child turns 2** through school start (plus children with deferred school start / *utsatt skolestart*). Eligibility is determined strictly by **birth-year cohort relative to the August 1 kindergarten-year boundary**, NOT chronological age on the evaluation date — for example, a child born `2024-12-15` turns 2 in calendar year `2026` and IS eligible from `2026-08-01` onward (e.g., on `2026-09-01` despite chronological age 1). Conversely, a child born `2024-12-15` is NOT eligible in `2026-01-01`–`2026-07-31` (Barnehageåret 2025/2026).
  - Barnehageåret `2025/2026` (`2026-01-01`–`2026-07-31`): eligible birth years `2020`, `2021`, `2022`, `2023` (plus deferred school start).
  - Barnehageåret `2026/2027` (`2026-08-01`–`2026-12-31`): eligible birth years `2021`, `2022`, `2023`, `2024` (plus deferred school start).
- **Dual-Date Statutory Household Income Threshold (strictly less than `<`)**:
  - `2026-01-01` – `2026-07-31` (`no-barnehage-2026-p1`): **`669,050 NOK`** (`householdIncome < 669,050`)
  - `2026-08-01` – `2026-12-31` (`no-barnehage-2026-p2`): **`692,465 NOK`** (`householdIncome < 692,465`)

#### D. Sibling Discount (`Søskenmoderasjon`, Forskrift § 3a)
Applies when siblings living permanently in the same household attend kindergarten (municipal or private) in the same municipality simultaneously.

| Child Rank in Household | Statutory Minimum Discount | Payable Share of Reduced Fee |
|---|---:|---:|
| **1st child** | `0%` | `100%` (`1.00`) |
| **2nd child** | `30%` | `70%` (`0.70`) |
| **3rd child and subsequent** | `100%` (Free tuition since `2023-08-01`) | `0%` (`0.00`) |

#### E. Meal Fee (`Kostpenger`, Forskrift § 1)
- Charged **in addition** to `makspris` at actual cost recovery.
- **Excluded** from `makspris`, the `6%` income cap, `gratis kjernetid`, and `søskenmoderasjon` under national statutory minimum rules.

### 3.2 Formula, Calculation Order & Statutory Rounding

Exact deterministic calculation order (using exact rational / BigInt integer arithmetic, rounding to integer NOK only at the per-child monthly output step):

1. **Determine Active 2026 Sub-Window**:
   - `2026-01-01` – `2026-07-31` (`no-barnehage-2026-p1`) → `gratisKjernetidLimit = 669,050 NOK`; kindergarten year start `2025` (eligible cohorts: birth year `≤ 2023`, i.e., turning 2+ in 2025, or deferred school start).
   - `2026-08-01` – `2026-12-31` (`no-barnehage-2026-p2`) → `gratisKjernetidLimit = 692,465 NOK`; kindergarten year start `2026` (eligible cohorts: birth year `≤ 2024`, i.e., turning 2+ in 2026, or deferred school start).
   - Any date outside `2026-01-01`..`2026-12-31` → reject (`out-of-window`).
2. **Zone `Makspris` & 6% Income Cap (Base Full-Time Monthly Rate, 11-month basis)**:
   - `zoneMakspris` = `1,200` (Zone 1–4), `700` (Zone 5–6), or `0` (Tiltakssonen).
   - Exact rational `monthlyCap6Pct = (householdIncome × 6) / (100 × 11) = (householdIncome × 3) / 550`.
   - `baseFullTimeMonthly = min(zoneMakspris, monthlyCap6Pct)`.
3. **Unified Linear Pro-Rata Place Fee & `Gratis kjernetid` Reduction** (for each child `i` with contracted weekly hours `H_i ∈ [1, 50]`, default `41` for full-time, and cohort eligibility `eligibleKjernetid_i`):
   - Step 3a (Place fee per § 2 lower part-time requirement): `placeFee_i = baseFullTimeMonthly × min(H_i, 41) / 41`.
   - Step 3b (`Gratis kjernetid` § 3c): `qualifiesKjernetid_i = eligibleKjernetid_i && (householdIncome < gratisKjernetidLimit)`.
     - If `qualifiesKjernetid_i`: `preSiblingMonthly_i = placeFee_i × max(H_i - 20, 0) / H_i`.
       - Notice: for `H_i ≤ 20`, `preSiblingMonthly_i = 0`; for `H_i = 41` (full-time), `preSiblingMonthly_i = baseFullTimeMonthly × 21 / 41`; for `H_i = 30` (part-time), `preSiblingMonthly_i = baseFullTimeMonthly × (30 / 41) × (10 / 30) = baseFullTimeMonthly × 10 / 41` (strictly monotonic: `0` at 20h, `10/41` at 30h, `21/41` at 41h).
     - Else: `preSiblingMonthly_i = placeFee_i`.
4. **Apply `Søskenmoderasjon` (Order of Operations per § 3a & § 3b)**:
   - Sibling discount is applied **after** the 6% income cap (on the income-reduced fee, NOT on unreduced `makspris`).
   - Child 1 pays `100%` (`1`), Child 2 pays `70%` (`7/10`), Child 3+ pays `0%` (`0`).
   - **Rounding**: Each child's monthly tuition is rounded `HALF_UP` to nearest integer NOK using exact BigInt division (`divRoundBigInt`).
5. **Add `Kostpenger` & Annualize (11-installment product assumption)**:
   - `householdTuitionMonthly = sum(childTuitionMonthly_i)`.
   - `householdMealMonthly = numChildren × mealFeePerChild`.
   - `householdTotalMonthly = householdTuitionMonthly + householdMealMonthly`.
   - `householdAnnualTuition = householdTuitionMonthly × 11`; `householdAnnualMeal = householdMealMonthly × 11`; `householdAnnualTotal = householdTotalMonthly × 11`.

- **Statutory Rules vs Documented Product Assumptions**:
  - **Hard Statutory Law**: Zone `makspris` (`1,200 / 700 / 0 NOK`), 11-month statutory annual cap basis (`13,200 / 7,700 / 0 NOK/yr`), `6%` household income cap applied before sibling discount, `§ 2` requirement that part-time (`< 41h/wk`) fees be set lower than full-time fees, `§ 3c` birth-year cohort eligibility (from August 1 of calendar year turning 2) and dual-date income limits (`669,050` / `692,465 NOK`, strictly `<`), `0 NOK` tuition when `H ≤ 20` and eligible, `§ 3a` sibling discount minimums (`0% / 30% / 100%`), and `§ 1` exclusion of `kostpenger` from statutory caps.
  - **Documented Product Assumptions (Non-Statutory Estimation Conventions)**:
    1. **11-installment billing schedule**: Assumes the most common Norwegian practice of 11 monthly bills per year (July payment-free) for both tuition and `kostpenger`. Municipalities may legally spread the exact same statutory annual cap (`13,200` / `7,700 NOK/yr`) across 12 installments.
    2. **Unified linear pro-rata part-time + `gratis kjernetid` formula**: `placeFee = base × min(H / 41, 1)` followed by `eligibleFee = placeFee × max(H - 20, 0) / H`. Statute (`§ 2`, `§ 3c`) guarantees 20 free hours/week and lower part-time fees without mandating one universal national formula; individual municipalities may use fixed percentage tiers (e.g., 50%, 60%, 80%).
    3. **Integer NOK `HALF_UP` rounding**: Monthly per-child tuition is rounded `HALF_UP` to whole kroner (*hele kroner*), matching typical municipal invoicing.
    4. **National baseline only**: Local municipal enhancements (e.g., Oslo district-specific `807,100 NOK` `gratis kjernetid` threshold or local meal-fee waivers) are excluded.

### 3.3 Eligibility, Exceptions & Exclusions
- **Household Income Basis (`§ 3b`, `§ 3c`, `§ 3d`)**: Assessed from the most recent prior-year tax assessment (*skattemelding*) for combined taxable personal income (*personinntekt*) and taxable capital income (*kapitalinntekt*). Households have a statutory right to submit updated documentation and be reassessed if there is a significant, lasting drop in current-year income (*vesentlig og varig endring i inntekt*).
- **Statutory Cohabiting Partner Definition (`§ 3d`)**: Household includes spouses, registered partners, and statutory cohabitants (*samboere*) who have lived together in a marriage-like relationship for **at least 12 of the last 18 months** OR who have a **shared child** (*felles barn*). Ordinary roommates / flatmates are NOT included in household income. For shared residence (*delt bosted*), income is taken from the household where the child is registered in *Folkeregisteret*.
- **Application Requirement**: Both `redusert foreldrebetaling` (6% cap) and `gratis kjernetid` require an annual application to the municipality where the child is registered (applies equally to municipal and private kindergartens).
- **Sibling Eligibility (`§ 3a`)**: Siblings must reside permanently in the same household and attend kindergartens within the same municipality (different kindergarten owners / private vs. municipal still qualify).
- **Exclusions**: Out-of-school care (*SFO / AKS*), local municipal extra subsidies, and private supplemental activity fees are out of scope.

---

## 4. Independent Ground-Truth Spot Checks（3–5 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding:

1. **Case 1 (Standard Zone 1–4, 1 Child, Full-Time — Full `Makspris`)**: `date = 2026-09-01`, `zone = zone_1_4` (`1,200 NOK`), `householdIncome = 850,000 NOK`, 1 child (born `2023`, `41h/wk`), `mealFee = 350 NOK/mo` → 6% cap `850,000 × 3 / 550 = 4,636.36 > 1,200` → `base = 1,200 NOK`; income `≥ 692,465` (no `gratis kjernetid`); tuition `1,200 NOK/mo` + meal `350 NOK/mo` = **`1,550 NOK/month`** (`17,050 NOK/year` over 11 billing months: `13,200` tuition + `3,850` meal).
2. **Case 2 (Rural Zone 5–6, 2 Children, Full-Time — `700 NOK` Makspris + 30% Sibling Discount)**: `date = 2026-09-01`, `zone = zone_5_6` (`700 NOK`), `householdIncome = 750,000 NOK`, 2 children (born `2022` & `2025`, `41h/wk`), `mealFee = 300 NOK/mo` → `base = 700 NOK`; Child 1 = `700 NOK`, Child 2 (`70%`) = `490 NOK` → tuition `1,190 NOK/mo` + meal `300 × 2 = 600 NOK/mo` = **`1,790 NOK/month`** (`19,690 NOK/year` over 11 months: `13,090` tuition + `6,600` meal).
3. **Case 3 (Standard Zone 1–4, 3 Children — 3rd Child 100% Free Tuition + Meal Fee Excluded)**: `date = 2026-09-01`, `zone = zone_1_4` (`1,200 NOK`), `householdIncome = 900,000 NOK`, 3 children (born `2021`, `2023`, `2025`, `41h/wk`), `mealFee = 400 NOK/mo` → Child 1 = `1,200 NOK`, Child 2 (`70%`) = `840 NOK`, Child 3 (`0%`) = `0 NOK` → tuition `2,040 NOK/mo` + meal `400 × 3 = 1,200 NOK/mo` = **`3,240 NOK/month`** (`35,640 NOK/year` over 11 months: `22,440` tuition + `13,200` meal).
4. **Case 4 (Low Income Triggering Both 6% Cap & `Gratis kjernetid` for Eligible Child)**: `date = 2026-09-01`, `zone = zone_1_4` (`1,200 NOK`), `householdIncome = 180,000 NOK` (`< 220,000` and `< 692,465`), 1 child (born `2023`, `41h/wk`), `mealFee = 350 NOK/mo` → 6% cap `180,000 × 3 / 550 = 981.818... NOK/mo`; `gratis kjernetid` fraction `21 / 41` → `981.818... × 21 / 41 = 502.882...` → rounded `HALF_UP` **`503 NOK/mo`** tuition + `350 NOK/mo` meal = **`853 NOK/month`** (`9,383 NOK/year` over 11 months: `5,533` tuition + `3,850` meal).
5. **Case 5 (Tiltakssonen Finnmark & Nord-Troms — Free Tuition + Meal Fee)**: `date = 2026-09-01`, `zone = tiltakssonen` (`0 NOK`), `householdIncome = 950,000 NOK`, 2 children (born `2022` & `2024`, `41h/wk`), `mealFee = 350 NOK/mo` → tuition `0 NOK/mo` + meal `350 × 2 = 700 NOK/mo` = **`700 NOK/month`** (`7,700 NOK/year` over 11 months: `0` tuition + `7,700` meal).
6. **Case 6 (Dual-Date `2026-08-01` Threshold Switch + Birth-Year Cohort Eligibility for Dec-2024 Child)**: `zone = zone_1_4` (`1,200 NOK`), `householdIncome = 680,000 NOK`, 1 child born `2024-12-15` (`41h/wk`), `mealFee = 0 NOK` → on `2026-06-15` (`680,000 ≥ 669,050` AND cohort 2024 not yet eligible) = **`1,200 NOK/month`** (`13,200 NOK/year`); on `2026-09-01` (`680,000 < 692,465` AND cohort 2024 IS eligible from `2026-08-01` despite chronological age 1) → `1,200 × 21 / 41 = 614.634...` → **`615 NOK/month`** (`6,765 NOK/year`).
7. **Case 7 (Unified Linear Pro-Rata Part-Time `30h/wk` + `Gratis kjernetid`)**: `date = 2026-09-01`, `zone = zone_1_4` (`1,200 NOK`), `householdIncome = 500,000 NOK` (`< 692,465`, `≥ 220,000`), 1 child (born `2023`, `30h/wk`), `mealFee = 0 NOK` → `placeFee = 1,200 × 30 / 41 = 878.048...`; `gratis kjernetid` remaining `(30 - 20) / 30 = 10 / 30` → `1,200 × 10 / 41 = 292.682...` → rounded `HALF_UP` **`293 NOK/month`** (`3,223 NOK/year`).

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Initial R0 baseline for Norway 2026 Barnehage Foreldrebetaling (`1,200 / 700 / 0 NOK` makspris, 6% cap, dual-date `669,050` / `692,465 NOK` gratis kjernetid, birth-year cohort rule, `§ 3d` cohabitation) | `verified-enacted-in-force` | S1, S2, S3, S4 | Codex R0 dual-verified (`01a2c718-558c-7312-a2db-d37c38a8973d`); `R0-VERIFIED` cleared for build |
| `2026-12-30` | Scheduled `2027-08-01` reform (`makspris` `1,000 / 500 NOK` and `gratis kjernetid` `718,780 NOK`) | `enacted-future-scheduled` | S5 | Logged as future-scheduled only; strictly excluded from 2026 active windows |

> Allowed classifications: `verified-enacted-in-force`（更新規格→Oracle→程式）｜`enacted-future-scheduled`（建未來版本規則集，不動現行）｜`draft-or-announcement`（僅追蹤，不改現行）｜`misread-or-false-alarm`（記誤判原因，維持原程式）｜`implementation-bug`（依已確認規格修程式）｜`insufficient-evidence`（暫緩變更，交叉查核）。
