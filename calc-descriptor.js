'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "no-barnehage",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "NO",
    "jurisdiction": "NO-National",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-08-01",
    "authority": "Kunnskapsdepartementet / Utdanningsdirektoratet (Udir) / Lovdata — Forskrift om foreldrebetaling i barnehager (FOR-2005-12-16-1478, §§ 1, 2, 3a, 3b, 3c, 3d) & Stortinget Statsbudsjettet 2025/2026",
    "officialUrl": "https://www.udir.no/regelverk-og-tilsyn/barnehage/foreldrebetaling/",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Oslo",
    "sources": [
      "Lovdata FOR-2005-12-16-1478 (§ 1 Makspris): Full-time kindergarten place (heldagstilbud >= 41 hours/week) capped at 1,200 NOK/month in standard municipalities (SSB Sentralitetssone 1–4), 700 NOK/month in least central rural municipalities (Sentralitetssone 5–6), and 0 NOK (free) in Tiltakssonen i Finnmark og Nord-Troms (effective 1 Aug 2025, continued through 2026; statutory annual cap basis = 11 monthly makspris units: 13,200 / 7,700 / 0 NOK/year).",
      "FOR-2005-12-16-1478 (§ 3b Redusert foreldrebetaling — 6% Rule): No household shall pay more than 6% of combined taxable personal and capital income for the 1st child's place (crossover 220,000 NOK in Zone 1–4, 128,333 NOK in Zone 5–6), applied BEFORE sibling discount. Based on prior-year tax assessment with right to apply upon sustained current-year income drop; § 3d cohabitation requires >= 12 of last 18 months marriage-like or shared child.",
      "FOR-2005-12-16-1478 (§ 3c Gratis kjernetid — 20 hours/week): Free 20 hours/week from August 1 of the calendar year turning 2 through school start (birth-year cohort rule, not chronological age) for households strictly below 669,050 NOK (2026-01-01 to 2026-07-31) or 692,465 NOK (2026-08-01 to 2026-12-31). Future 2027-08-01 reform (makspris 1,000 / 500 NOK, gratis kjernetid 718,780 NOK) is strictly excluded from 2026.",
      "FOR-2005-12-16-1478 (§ 3a Søskenmoderasjon & § 1 Kostpenger): Minimum 30% sibling discount for 2nd child (pays 70% of reduced fee) and 100% discount (free tuition) for 3rd and subsequent children in the same municipality. Meal fees (kostpenger) are charged on top and excluded from makspris, 6% cap, gratis kjernetid, and sibling discount."
    ],
    "exclusions": [
      "Informational local estimate only — does not replace official municipal decisions on redusert foreldrebetaling or gratis kjernetid.",
      "National statutory baseline only; local municipal enhancements (such as Oslo district-specific 807,100 NOK gratis kjernetid thresholds or local meal-fee waivers) are excluded.",
      "Out-of-school care (SFO / AKS) and private supplemental activity fees are out of scope.",
      "Enacted future 2027-08-01 rates (makspris 1,000 / 500 NOK and gratis kjernetid 718,780 NOK) are strictly excluded from 2026 calculations."
    ],
    "assumptions": [
      "All monetary values are calculated 100% in exact integer NOK (moneyDigits = 0, BigInt, zero floating-point) using HALF_UP rounding per child per month.",
      "Assumes 11 monthly billing installments per year (typically July payment-free) for both tuition and kostpenger; municipalities billing 12 installments must still observe the same statutory 11-month annual tuition cap.",
      "Part-time (< 41h/wk) and remaining hours above 20h gratis kjernetid use the unified linear pro-rata product estimation convention: placeFee = base × min(H / 41, 1), then eligibleFee = placeFee × max(H - 20, 0) / H (0 NOK when H <= 20; 21/41 for 41h full-time; 10/41 for 30h)."
    ]
  },
  "privacy": {
    "storage": "local",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "no-barnehage-2026-p1",
      "from": "2026-01-01",
      "toExclusive": "2026-08-01",
      "paramsRef": "no2026p1"
    },
    {
      "id": "no-barnehage-2026-p2",
      "from": "2026-08-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "no2026p2"
    }
  ],
  "format": {
    "currency": "NOK",
    "moneyDigits": 0,
    "decimal": ",",
    "group": " ",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "municipalityZone",
      "type": "enum",
      "options": [
        "zone_1_4",
        "zone_5_6",
        "tiltakssonen"
      ],
      "default": "zone_1_4",
      "privacy": "public",
      "required": true
    },
    {
      "id": "householdIncomeNok",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "650000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "childCount",
      "type": "integer",
      "min": "1",
      "max": "5",
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "child1BirthYear",
      "type": "integer",
      "min": "2019",
      "max": "2026",
      "default": "2023",
      "privacy": "private",
      "required": true
    },
    {
      "id": "child2BirthYear",
      "type": "integer",
      "min": "2019",
      "max": "2026",
      "default": "2025",
      "privacy": "private",
      "required": true
    },
    {
      "id": "hoursPerWeek",
      "type": "integer",
      "min": "1",
      "max": "50",
      "default": "41",
      "privacy": "private",
      "required": true
    },
    {
      "id": "mealFeeMonthlyNok",
      "type": "money",
      "min": "0",
      "max": "5000",
      "default": "350",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "standard-1child-full",
      "kind": "official",
      "values": {
        "municipalityZone": "zone_1_4",
        "householdIncomeNok": "850000",
        "childCount": "1",
        "child1BirthYear": "2023",
        "child2BirthYear": "2025",
        "hoursPerWeek": "41",
        "mealFeeMonthlyNok": "350"
      }
    },
    {
      "id": "rural-2children-zone56",
      "kind": "official",
      "values": {
        "municipalityZone": "zone_5_6",
        "householdIncomeNok": "750000",
        "childCount": "2",
        "child1BirthYear": "2022",
        "child2BirthYear": "2025",
        "hoursPerWeek": "41",
        "mealFeeMonthlyNok": "300"
      }
    },
    {
      "id": "low-income-6pct-kjernetid",
      "kind": "official",
      "values": {
        "municipalityZone": "zone_1_4",
        "householdIncomeNok": "180000",
        "childCount": "1",
        "child1BirthYear": "2023",
        "child2BirthYear": "2025",
        "hoursPerWeek": "41",
        "mealFeeMonthlyNok": "350"
      }
    },
    {
      "id": "tiltakssonen-free",
      "kind": "official",
      "values": {
        "municipalityZone": "tiltakssonen",
        "householdIncomeNok": "950000",
        "childCount": "2",
        "child1BirthYear": "2022",
        "child2BirthYear": "2024",
        "hoursPerWeek": "41",
        "mealFeeMonthlyNok": "350"
      }
    }
  ],
  "params": {
    "no2026p1": {
      "maksprisZone14": "1200",
      "maksprisZone56": "700",
      "maksprisTiltak": "0",
      "billingMonths": "11",
      "fullTimeHours": "41",
      "freeCoreHours": "20",
      "cap6Numerator": "3",
      "cap6Denominator": "550",
      "sibling2ShareNum": "7",
      "sibling2ShareDen": "10",
      "gratisKjernetidLimitNok": "669050",
      "kjernetidMaxBirthYear": "2023",
      "minChildCount": "1",
      "maxChildCount": "5",
      "minBirthYear": "2019",
      "maxBirthYear": "2026",
      "minHoursPerWeek": "1",
      "maxHoursPerWeek": "50",
      "maxIncomeNok": "100000000",
      "maxMealFeeNok": "5000"
    },
    "no2026p2": {
      "maksprisZone14": "1200",
      "maksprisZone56": "700",
      "maksprisTiltak": "0",
      "billingMonths": "11",
      "fullTimeHours": "41",
      "freeCoreHours": "20",
      "cap6Numerator": "3",
      "cap6Denominator": "550",
      "sibling2ShareNum": "7",
      "sibling2ShareDen": "10",
      "gratisKjernetidLimitNok": "692465",
      "kjernetidMaxBirthYear": "2024",
      "minChildCount": "1",
      "maxChildCount": "5",
      "minBirthYear": "2019",
      "maxBirthYear": "2026",
      "minHoursPerWeek": "1",
      "maxHoursPerWeek": "50",
      "maxIncomeNok": "100000000",
      "maxMealFeeNok": "5000"
    }
  },
  "nodes": [
    {
      "id": "checkedIncomeNok",
      "op": "round.clamp",
      "args": [
        "$in.householdIncomeNok"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxIncomeNok",
      "errorField": "householdIncomeNok"
    },
    {
      "id": "checkedChildCount",
      "op": "round.clamp",
      "args": [
        "$in.childCount"
      ],
      "hardMin": "$p.minChildCount",
      "hardMax": "$p.maxChildCount",
      "errorField": "childCount"
    },
    {
      "id": "checkedChild1BirthYear",
      "op": "round.clamp",
      "args": [
        "$in.child1BirthYear"
      ],
      "hardMin": "$p.minBirthYear",
      "hardMax": "$p.maxBirthYear",
      "errorField": "child1BirthYear"
    },
    {
      "id": "checkedChild2BirthYear",
      "op": "round.clamp",
      "args": [
        "$in.child2BirthYear"
      ],
      "hardMin": "$p.minBirthYear",
      "hardMax": "$p.maxBirthYear",
      "errorField": "child2BirthYear"
    },
    {
      "id": "checkedHoursPerWeek",
      "op": "round.clamp",
      "args": [
        "$in.hoursPerWeek"
      ],
      "hardMin": "$p.minHoursPerWeek",
      "hardMax": "$p.maxHoursPerWeek",
      "errorField": "hoursPerWeek"
    },
    {
      "id": "checkedMealFeeNok",
      "op": "round.clamp",
      "args": [
        "$in.mealFeeMonthlyNok"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxMealFeeNok",
      "errorField": "mealFeeMonthlyNok"
    },
    {
      "id": "isZone14",
      "op": "logic.eq",
      "args": [
        "$in.municipalityZone",
        {
          "literal": "zone_1_4"
        }
      ]
    },
    {
      "id": "isZone56",
      "op": "logic.eq",
      "args": [
        "$in.municipalityZone",
        {
          "literal": "zone_5_6"
        }
      ]
    },
    {
      "id": "isTiltakssonen",
      "op": "logic.eq",
      "args": [
        "$in.municipalityZone",
        {
          "literal": "tiltakssonen"
        }
      ]
    },
    {
      "id": "zoneMakspris56Or0",
      "op": "logic.if",
      "args": [
        "$n.isZone56",
        "$p.maksprisZone56",
        "$p.maksprisTiltak"
      ]
    },
    {
      "id": "zoneMaksprisRaw",
      "op": "logic.if",
      "args": [
        "$n.isZone14",
        "$p.maksprisZone14",
        "$n.zoneMakspris56Or0"
      ]
    },
    {
      "id": "zoneMaksprisMonthlyNok",
      "op": "math.add",
      "args": [
        "$n.zoneMaksprisRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "zoneMaksprisScaled550",
      "op": "math.mul",
      "args": [
        "$n.zoneMaksprisMonthlyNok",
        "$p.cap6Denominator"
      ]
    },
    {
      "id": "cap6Scaled550",
      "op": "math.mul",
      "args": [
        "$n.checkedIncomeNok",
        "$p.cap6Numerator"
      ]
    },
    {
      "id": "zoneNotFree",
      "op": "logic.gt",
      "args": [
        "$n.zoneMaksprisMonthlyNok",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "capBelowMakspris",
      "op": "logic.lt",
      "args": [
        "$n.cap6Scaled550",
        "$n.zoneMaksprisScaled550"
      ]
    },
    {
      "id": "incomeCapBinding",
      "op": "logic.and",
      "args": [
        "$n.zoneNotFree",
        "$n.capBelowMakspris"
      ]
    },
    {
      "id": "baseScaled550",
      "op": "math.min",
      "args": [
        "$n.zoneMaksprisScaled550",
        "$n.cap6Scaled550"
      ]
    },
    {
      "id": "baseFullTimeMonthlyNok",
      "op": "math.divRound",
      "args": [
        "$n.baseScaled550",
        "$p.cap6Denominator"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "incomeBelowKjernetid",
      "op": "logic.lt",
      "args": [
        "$n.checkedIncomeNok",
        "$p.gratisKjernetidLimitNok"
      ]
    },
    {
      "id": "child1CohortEligible",
      "op": "logic.lte",
      "args": [
        "$n.checkedChild1BirthYear",
        "$p.kjernetidMaxBirthYear"
      ]
    },
    {
      "id": "child2CohortEligible",
      "op": "logic.lte",
      "args": [
        "$n.checkedChild2BirthYear",
        "$p.kjernetidMaxBirthYear"
      ]
    },
    {
      "id": "hasSecondChild",
      "op": "logic.gte",
      "args": [
        "$n.checkedChildCount",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "hasThirdPlusChild",
      "op": "logic.gte",
      "args": [
        "$n.checkedChildCount",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "child1QualifiesKjernetid",
      "op": "logic.and",
      "args": [
        "$n.incomeBelowKjernetid",
        "$n.child1CohortEligible"
      ]
    },
    {
      "id": "child2QualifiesKjernetid",
      "op": "logic.and",
      "args": [
        "$n.hasSecondChild",
        "$n.incomeBelowKjernetid",
        "$n.child2CohortEligible"
      ]
    },
    {
      "id": "effectivePlaceHours",
      "op": "math.min",
      "args": [
        "$n.checkedHoursPerWeek",
        "$p.fullTimeHours"
      ]
    },
    {
      "id": "hoursAboveCoreRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedHoursPerWeek",
        "$p.freeCoreHours"
      ]
    },
    {
      "id": "billableCoreHours",
      "op": "math.max",
      "args": [
        "$n.hoursAboveCoreRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "stdHoursNum",
      "op": "math.mul",
      "args": [
        "$n.effectivePlaceHours",
        "$n.checkedHoursPerWeek"
      ]
    },
    {
      "id": "kjernetidHoursNum",
      "op": "math.mul",
      "args": [
        "$n.effectivePlaceHours",
        "$n.billableCoreHours"
      ]
    },
    {
      "id": "hoursDenStep1",
      "op": "math.mul",
      "args": [
        "$p.cap6Denominator",
        "$p.fullTimeHours"
      ]
    },
    {
      "id": "child1Den",
      "op": "math.mul",
      "args": [
        "$n.hoursDenStep1",
        "$n.checkedHoursPerWeek"
      ]
    },
    {
      "id": "child1ActiveHoursNum",
      "op": "logic.if",
      "args": [
        "$n.child1QualifiesKjernetid",
        "$n.kjernetidHoursNum",
        "$n.stdHoursNum"
      ]
    },
    {
      "id": "child1Num",
      "op": "math.mul",
      "args": [
        "$n.baseScaled550",
        "$n.child1ActiveHoursNum"
      ]
    },
    {
      "id": "child1TuitionMonthlyNok",
      "op": "math.divRound",
      "args": [
        "$n.child1Num",
        "$n.child1Den"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "child2ActiveHoursNum",
      "op": "logic.if",
      "args": [
        "$n.child2QualifiesKjernetid",
        "$n.kjernetidHoursNum",
        "$n.stdHoursNum"
      ]
    },
    {
      "id": "child2NumStep1",
      "op": "math.mul",
      "args": [
        "$n.baseScaled550",
        "$n.child2ActiveHoursNum"
      ]
    },
    {
      "id": "child2Num",
      "op": "math.mul",
      "args": [
        "$n.child2NumStep1",
        "$p.sibling2ShareNum"
      ]
    },
    {
      "id": "child2Den",
      "op": "math.mul",
      "args": [
        "$n.child1Den",
        "$p.sibling2ShareDen"
      ]
    },
    {
      "id": "child2TuitionRawNok",
      "op": "math.divRound",
      "args": [
        "$n.child2Num",
        "$n.child2Den"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "child2TuitionMonthlyNok",
      "op": "logic.if",
      "args": [
        "$n.hasSecondChild",
        "$n.child2TuitionRawNok",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tuitionMonthlyNok",
      "op": "math.add",
      "args": [
        "$n.child1TuitionMonthlyNok",
        "$n.child2TuitionMonthlyNok"
      ]
    },
    {
      "id": "mealMonthlyNok",
      "op": "math.mul",
      "args": [
        "$n.checkedChildCount",
        "$n.checkedMealFeeNok"
      ]
    },
    {
      "id": "totalMonthlyNok",
      "op": "math.add",
      "args": [
        "$n.tuitionMonthlyNok",
        "$n.mealMonthlyNok"
      ]
    },
    {
      "id": "tuitionAnnualNok",
      "op": "math.mul",
      "args": [
        "$n.tuitionMonthlyNok",
        "$p.billingMonths"
      ]
    },
    {
      "id": "mealAnnualNok",
      "op": "math.mul",
      "args": [
        "$n.mealMonthlyNok",
        "$p.billingMonths"
      ]
    },
    {
      "id": "totalAnnualNok",
      "op": "math.mul",
      "args": [
        "$n.totalMonthlyNok",
        "$p.billingMonths"
      ]
    },
    {
      "id": "zoneUndiscountedMonthlyNok",
      "op": "math.mul",
      "args": [
        "$n.checkedChildCount",
        "$n.zoneMaksprisMonthlyNok"
      ]
    },
    {
      "id": "rawSavingsMonthlyNok",
      "op": "math.sub",
      "args": [
        "$n.zoneUndiscountedMonthlyNok",
        "$n.tuitionMonthlyNok"
      ]
    },
    {
      "id": "totalSavingsMonthlyNok",
      "op": "math.max",
      "args": [
        "$n.rawSavingsMonthlyNok",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalSavingsAnnualNok",
      "op": "math.mul",
      "args": [
        "$n.totalSavingsMonthlyNok",
        "$p.billingMonths"
      ]
    },
    {
      "id": "activeKjernetidLimitNok",
      "op": "math.add",
      "args": [
        "$p.gratisKjernetidLimitNok",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "activeKjernetidMaxBirthYear",
      "op": "math.add",
      "args": [
        "$p.kjernetidMaxBirthYear",
        {
          "int": "0"
        }
      ]
    }
  ],
  "outputs": [
    {
      "id": "zoneMaksprisMonthlyNok",
      "ref": "$n.zoneMaksprisMonthlyNok",
      "type": "money"
    },
    {
      "id": "baseFullTimeMonthlyNok",
      "ref": "$n.baseFullTimeMonthlyNok",
      "type": "money"
    },
    {
      "id": "incomeCapBinding",
      "ref": "$n.incomeCapBinding",
      "type": "boolean"
    },
    {
      "id": "incomeBelowKjernetid",
      "ref": "$n.incomeBelowKjernetid",
      "type": "boolean"
    },
    {
      "id": "child1CohortEligible",
      "ref": "$n.child1CohortEligible",
      "type": "boolean"
    },
    {
      "id": "child2CohortEligible",
      "ref": "$n.child2CohortEligible",
      "type": "boolean"
    },
    {
      "id": "child1QualifiesKjernetid",
      "ref": "$n.child1QualifiesKjernetid",
      "type": "boolean"
    },
    {
      "id": "child2QualifiesKjernetid",
      "ref": "$n.child2QualifiesKjernetid",
      "type": "boolean"
    },
    {
      "id": "hasThirdPlusChild",
      "ref": "$n.hasThirdPlusChild",
      "type": "boolean"
    },
    {
      "id": "activeKjernetidLimitNok",
      "ref": "$n.activeKjernetidLimitNok",
      "type": "money"
    },
    {
      "id": "activeKjernetidMaxBirthYear",
      "ref": "$n.activeKjernetidMaxBirthYear",
      "type": "integer"
    },
    {
      "id": "child1TuitionMonthlyNok",
      "ref": "$n.child1TuitionMonthlyNok",
      "type": "money"
    },
    {
      "id": "child2TuitionMonthlyNok",
      "ref": "$n.child2TuitionMonthlyNok",
      "type": "money"
    },
    {
      "id": "tuitionMonthlyNok",
      "ref": "$n.tuitionMonthlyNok",
      "type": "money"
    },
    {
      "id": "mealMonthlyNok",
      "ref": "$n.mealMonthlyNok",
      "type": "money"
    },
    {
      "id": "totalMonthlyNok",
      "ref": "$n.totalMonthlyNok",
      "type": "money"
    },
    {
      "id": "tuitionAnnualNok",
      "ref": "$n.tuitionAnnualNok",
      "type": "money"
    },
    {
      "id": "mealAnnualNok",
      "ref": "$n.mealAnnualNok",
      "type": "money"
    },
    {
      "id": "totalAnnualNok",
      "ref": "$n.totalAnnualNok",
      "type": "money"
    },
    {
      "id": "totalSavingsMonthlyNok",
      "ref": "$n.totalSavingsMonthlyNok",
      "type": "money"
    },
    {
      "id": "totalSavingsAnnualNok",
      "ref": "$n.totalSavingsAnnualNok",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalMonthlyNok",
          "totalAnnualNok",
          "tuitionMonthlyNok",
          "totalSavingsAnnualNok"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "zone14-default-1child-850k",
      "zone56-2children-750k",
      "zone14-3children-free3rd-900k",
      "zone14-5children-345free-900k",
      "low-income-180k-6pct-and-kjernetid-41h",
      "low-income-180k-2children-6pct-sibling-order",
      "low-income-180k-2children-mixed-kjernetid-and-6pct",
      "tiltakssonen-2children-free-plus-meal",
      "dec2024-child-on-2026-06-15-not-eligible",
      "dec2024-child-on-2026-09-01-eligible",
      "p1-kjernetid-exact-below-669049",
      "p1-kjernetid-exact-at-669050-ineligible",
      "p2-kjernetid-exact-below-692464",
      "p2-kjernetid-exact-at-692465-ineligible",
      "dual-date-680k-p1-ineligible",
      "dual-date-680k-p2-eligible-20h-free",
      "parttime-30h-with-kjernetid",
      "parttime-30h-without-kjernetid",
      "parttime-15h-with-kjernetid-zero",
      "cap6pct-zone14-exact-220000-not-binding",
      "cap6pct-zone14-219999-binding",
      "cap6pct-zone14-200000-binding",
      "cap6pct-zone56-128333-binding",
      "cap6pct-zone56-100000-binding",
      "zone56-kjernetid-500k-41h",
      "zone56-2children-both-kjernetid-500k",
      "zero-income-zero-tuition",
      "fulltime-45h-with-kjernetid"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
