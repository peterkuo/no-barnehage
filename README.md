# Barnehage Makspris & Moderasjon (2026) — `no-barnehage`

100% offline Norwegian kindergarten fee & moderation calculator (*Forskrift om foreldrebetaling i barnehager*, `FOR-2005-12-16-1478`, 2026) built on `calculator-kit` v1.1.0 with exact BigInt integer NOK arithmetic.

## Coverage (2026 Statutory Rules)
- **National `Makspris` (§ 1)**: `1,200 NOK/mo` (SSB Centrality Zones 1–4), `700 NOK/mo` (Zones 5–6), `0 NOK` (Tiltakssonen i Finnmark og Nord-Troms) on an 11-month statutory annual cap basis (`13,200` / `7,700` / `0 NOK/yr`).
- **6% Household Income Cap (`Redusert foreldrebetaling`, § 3b)**: Max 6% of combined taxable personal and capital income for the 1st child, applied **before** sibling discounts.
- **20h/week Free Core Time (`Gratis kjernetid`, § 3c)**: Birth-year cohort rule from August 1 of the calendar year turning 2, with dual 2026 thresholds (`< 669,050 NOK` Jan–Jul 2026; `< 692,465 NOK` Aug–Dec 2026).
- **Sibling Discount (`Søskenmoderasjon`, § 3a)**: 1st child 100%, 2nd child 70% (`−30%`), 3rd+ child 0% (100% free tuition).
- **Meal Fee (`Kostpenger`, § 1)**: Billed separately on top of tuition and excluded from all statutory caps.

## Local Verification
```powershell
node ../webapp-kit/tools/check-law-spec.mjs no-barnehage --require-r0-verified
node ../webapp-kit/tools/upgrade-fleet.mjs --apps no-barnehage --rebuild-offline --verify --smoke
node ../webapp-kit/tools/verify-calc-app.mjs no-barnehage --smoke --require-law-spec
```
