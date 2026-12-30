# AGENTS.md — `no-barnehage`

- **定位**：挪威 2026 幼兒園法定上限費與減免試算（*Barnehage Makspris & Moderasjon*，Model M14，`(A)` 類硬法規地區限定，雙語 `nb` + `en`）。
- **核心原則**：
  1. 法源與計算規則以 [docs/LAW-SPEC.md](docs/LAW-SPEC.md) 為唯一依據（R0 獨立雙核 `R0-VERIFIED`）。
  2. 所有金額運算皆採 `calculator-kit` v1.1.0 純 BigInt 整數 NOK（`moneyDigits: 0`，`HALF_UP`），嚴禁浮點數或靜默夾值。
  3. 雙窗口 2026 規則集：`no-barnehage-2026-p1`（`2026-01-01`–`2026-07-31`，Gratis kjernetid `< 669,050 NOK`，出生年 `≤ 2023`）與 `no-barnehage-2026-p2`（`2026-08-01`–`2026-12-31`，Gratis kjernetid `< 692,465 NOK`，出生年 `≤ 2024`）。嚴禁將 `2027-08-01` 未來修法提前套用於 2026。
  4. 驗收必過：`check-law-spec.mjs --require-r0-verified`、`upgrade-fleet.mjs --apps no-barnehage --rebuild-offline --verify --smoke`、`verify-calc-app.mjs no-barnehage --smoke --require-law-spec`、`stability-lint.mjs . --strict`、`test-profile.mjs . --require-confirmed`。
