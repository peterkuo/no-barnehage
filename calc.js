'use strict';

// Single-source-of-truth adapter delegating all Norway 2026 Barnehage
// Foreldrebetaling (Makspris, 6% cap, Gratis kjernetid, Søskenmoderasjon)
// exact BigInt integer NOK calculations to calculator-kit v1.1.0 + calc-descriptor.js.
const NoBarnehageCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const P1 = DESCRIPTOR.params.no2026p1;
const P2 = DESCRIPTOR.params.no2026p2;

const LAW_META = Object.freeze({
  region: 'NO',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('isLawReviewDue requires a valid Date');
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: LAW_META.timeZone || 'Europe/Oslo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  const localDay = Number(`${parts.year}${parts.month}${parts.day}`);
  return localDay >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const MAX_INCOME_NOK = Number(P2.maxIncomeNok); // 100000000
const MIN_CHILD_COUNT = Number(P2.minChildCount); // 1
const MAX_CHILD_COUNT = Number(P2.maxChildCount); // 5
const MIN_BIRTH_YEAR = Number(P2.minBirthYear); // 2019
const MAX_BIRTH_YEAR = Number(P2.maxBirthYear); // 2026
const MIN_HOURS_PER_WEEK = Number(P2.minHoursPerWeek); // 1
const MAX_HOURS_PER_WEEK = Number(P2.maxHoursPerWeek); // 50
const MAX_MEAL_FEE_NOK = Number(P2.maxMealFeeNok); // 5000
const KJERNETID_LIMIT_P1 = Number(P1.gratisKjernetidLimitNok); // 669050
const KJERNETID_LIMIT_P2 = Number(P2.gratisKjernetidLimitNok); // 692465

const VALID_PERIODS = Object.freeze(['2026-p2', '2026-p1']);
const VALID_ZONES = Object.freeze(['zone_1_4', 'zone_5_6', 'tiltakssonen']);

const DEFAULT_EVALUATION_DATE_P2 = '2026-09-01';
const DEFAULT_EVALUATION_DATE_P1 = '2026-06-15';

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'period',
  'municipalityZone',
  'householdIncomeNok',
  'childCount',
  'child1BirthYear',
  'child2BirthYear',
  'hoursPerWeek',
  'mealFeeMonthlyNok'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'householdIncomeNok',
  'childCount',
  'child1BirthYear',
  'child2BirthYear',
  'hoursPerWeek',
  'mealFeeMonthlyNok'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  'period',
  'municipalityZone',
  'householdIncomeNok',
  'childCount',
  'child1BirthYear',
  'child2BirthYear',
  'hoursPerWeek',
  'mealFeeMonthlyNok',
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze([
  'evaluationDate',
  'now'
]);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const HASH_KEY_SET = new Set(['p', 'z', 'inc', 'ch', 'y1', 'y2', 'h', 'meal']);

const DEFAULT_STATE = Object.freeze({
  period: '2026-p2',
  municipalityZone: 'zone_1_4',
  householdIncomeNok: 650000,
  childCount: 1,
  child1BirthYear: 2023,
  child2BirthYear: 2025,
  hoursPerWeek: 41,
  mealFeeMonthlyNok: 350
});

const SCENARIO_PRESETS = Object.freeze({
  standard1Child: Object.freeze({
    period: '2026-p2',
    municipalityZone: 'zone_1_4',
    householdIncomeNok: 850000,
    childCount: 1,
    child1BirthYear: 2023,
    child2BirthYear: 2025,
    hoursPerWeek: 41,
    mealFeeMonthlyNok: 350
  }),
  rural2Children: Object.freeze({
    period: '2026-p2',
    municipalityZone: 'zone_5_6',
    householdIncomeNok: 750000,
    childCount: 2,
    child1BirthYear: 2022,
    child2BirthYear: 2025,
    hoursPerWeek: 41,
    mealFeeMonthlyNok: 300
  }),
  lowIncome6PctKjernetid: Object.freeze({
    period: '2026-p2',
    municipalityZone: 'zone_1_4',
    householdIncomeNok: 180000,
    childCount: 1,
    child1BirthYear: 2023,
    child2BirthYear: 2025,
    hoursPerWeek: 41,
    mealFeeMonthlyNok: 350
  }),
  tiltakssonenFree: Object.freeze({
    period: '2026-p2',
    municipalityZone: 'tiltakssonen',
    householdIncomeNok: 950000,
    childCount: 2,
    child1BirthYear: 2022,
    child2BirthYear: 2024,
    hoursPerWeek: 41,
    mealFeeMonthlyNok: 350
  })
});

function toNokBigInt(val) {
  if (typeof val === 'bigint') return val;
  if (typeof val === 'number') {
    return CK.roundMajorNumberToMinorBigInt(val, 0, 'HALF_UP');
  }
  if (typeof val === 'string' && /^-?\d+$/.test(val.trim())) {
    return BigInt(val.trim());
  }
  throw new TypeError('Expected integer NOK amount');
}

function fmtNok(val, lang = 'nb') {
  const minor = toNokBigInt(val);
  const group = lang === 'en' ? ',' : '\u00a0';
  return CK.formatMinorCurrencyBigInt(minor, {
    digits: 0,
    decimal: ',',
    group,
    symbol: 'kr',
    symbolPosition: 'suffix',
    space: '\u00a0'
  });
}

function fmtSignedNok(val, lang = 'nb') {
  const minor = toNokBigInt(val);
  const group = lang === 'en' ? ',' : '\u00a0';
  return CK.formatMinorCurrencyBigInt(minor, {
    digits: 0,
    decimal: ',',
    group,
    symbol: 'kr',
    symbolPosition: 'suffix',
    space: '\u00a0',
    signed: true
  });
}

function parseIntStrict(raw, { min = 0, max = MAX_INCOME_NOK } = {}) {
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw) || raw < min || raw > max) return null;
    return raw;
  }
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < min || n > max) return null;
  return n;
}

function parseNokStrict(raw, { minNok = 0, maxNok = MAX_INCOME_NOK } = {}) {
  return parseIntStrict(raw, { min: minNok, max: maxNok });
}

function normalizeStateRuntime(input) {
  CK.assertPlainObjectKeys(input, RUNTIME_STATE_KEY_SET, {
    allowUndefinedValues: false,
    rejectAccessors: true,
    label: 'state'
  });

  const period = Object.hasOwn(input, 'period') ? input.period : DEFAULT_STATE.period;
  if (!VALID_PERIODS.includes(period)) throw new RangeError(`Invalid period: ${period}`);

  const municipalityZone = Object.hasOwn(input, 'municipalityZone') ? input.municipalityZone : DEFAULT_STATE.municipalityZone;
  if (!VALID_ZONES.includes(municipalityZone)) throw new RangeError(`Invalid municipalityZone: ${municipalityZone}`);

  const readIntField = (key, min, max, fb) => {
    if (!Object.hasOwn(input, key)) return fb;
    const v = input[key];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min || v > max) {
      throw new RangeError(`Invalid ${key}: ${v}`);
    }
    return v;
  };

  return {
    period,
    municipalityZone,
    householdIncomeNok: readIntField('householdIncomeNok', 0, MAX_INCOME_NOK, DEFAULT_STATE.householdIncomeNok),
    childCount: readIntField('childCount', MIN_CHILD_COUNT, MAX_CHILD_COUNT, DEFAULT_STATE.childCount),
    child1BirthYear: readIntField('child1BirthYear', MIN_BIRTH_YEAR, MAX_BIRTH_YEAR, DEFAULT_STATE.child1BirthYear),
    child2BirthYear: readIntField('child2BirthYear', MIN_BIRTH_YEAR, MAX_BIRTH_YEAR, DEFAULT_STATE.child2BirthYear),
    hoursPerWeek: readIntField('hoursPerWeek', MIN_HOURS_PER_WEEK, MAX_HOURS_PER_WEEK, DEFAULT_STATE.hoursPerWeek),
    mealFeeMonthlyNok: readIntField('mealFeeMonthlyNok', 0, MAX_MEAL_FEE_NOK, DEFAULT_STATE.mealFeeMonthlyNok)
  };
}

function encodeScenarioHash(state) {
  const s = normalizeStateRuntime(state);
  const parts = [
    `p=${encodeURIComponent(s.period)}`,
    `z=${encodeURIComponent(s.municipalityZone)}`,
    `inc=${s.householdIncomeNok}`,
    `ch=${s.childCount}`,
    `y1=${s.child1BirthYear}`,
    `y2=${s.child2BirthYear}`,
    `h=${s.hoursPerWeek}`,
    `meal=${s.mealFeeMonthlyNok}`
  ];
  return `#${parts.join('&')}`;
}

function parseScenarioHashStatus(rawHash) {
  const parsed = CK.parseStrictScenarioHash(rawHash, HASH_KEY_SET);
  if (parsed.status === 'empty') {
    return { status: 'empty', state: null, reason: null };
  }
  if (parsed.status !== 'valid') {
    return { status: 'invalid', state: null, reason: parsed.reason || 'invalid-hash' };
  }

  const p = parsed.params;
  const next = { ...DEFAULT_STATE };

  if (Object.hasOwn(p, 'p')) {
    if (!VALID_PERIODS.includes(p.p)) return { status: 'invalid', state: null, reason: 'invalid-period' };
    next.period = p.p;
  }
  if (Object.hasOwn(p, 'z')) {
    if (!VALID_ZONES.includes(p.z)) return { status: 'invalid', state: null, reason: 'invalid-zone' };
    next.municipalityZone = p.z;
  }
  if (Object.hasOwn(p, 'inc')) {
    const v = parseNokStrict(p.inc, { minNok: 0, maxNok: MAX_INCOME_NOK });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-income' };
    next.householdIncomeNok = v;
  }
  if (Object.hasOwn(p, 'ch')) {
    const v = parseIntStrict(p.ch, { min: MIN_CHILD_COUNT, max: MAX_CHILD_COUNT });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-childCount' };
    next.childCount = v;
  }
  if (Object.hasOwn(p, 'y1')) {
    const v = parseIntStrict(p.y1, { min: MIN_BIRTH_YEAR, max: MAX_BIRTH_YEAR });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-child1BirthYear' };
    next.child1BirthYear = v;
  }
  if (Object.hasOwn(p, 'y2')) {
    const v = parseIntStrict(p.y2, { min: MIN_BIRTH_YEAR, max: MAX_BIRTH_YEAR });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-child2BirthYear' };
    next.child2BirthYear = v;
  }
  if (Object.hasOwn(p, 'h')) {
    const v = parseIntStrict(p.h, { min: MIN_HOURS_PER_WEEK, max: MAX_HOURS_PER_WEEK });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-hoursPerWeek' };
    next.hoursPerWeek = v;
  }
  if (Object.hasOwn(p, 'meal')) {
    const v = parseNokStrict(p.meal, { minNok: 0, maxNok: MAX_MEAL_FEE_NOK });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-mealFeeMonthlyNok' };
    next.mealFeeMonthlyNok = v;
  }

  return { status: 'valid', state: next, reason: null };
}

function parseScenarioHash(rawHash) {
  const res = parseScenarioHashStatus(rawHash);
  return res.status === 'valid' ? res.state : null;
}

function failResult(reason, errorField = null) {
  return {
    ok: false,
    actionsAllowed: false,
    reason,
    errorField
  };
}

function formatEngineOutput(res, evalDate, period, rawInputs) {
  if (!res.actionsAllowed) {
    return failResult(res.reason || 'evaluation-failed', res.errorField || null);
  }
  const o = res.snapshot.outputs;
  const toInt = k => Number(o[k]);
  return {
    ok: true,
    actionsAllowed: true,
    snapshot: res.snapshot,
    ruleSetId: res.snapshot.ruleSetId,
    evaluationDate: evalDate,
    period,
    municipalityZone: rawInputs.municipalityZone,
    householdIncomeNok: Number(rawInputs.householdIncomeNok),
    childCount: Number(rawInputs.childCount),
    child1BirthYear: Number(rawInputs.child1BirthYear),
    child2BirthYear: Number(rawInputs.child2BirthYear),
    hoursPerWeek: Number(rawInputs.hoursPerWeek),
    mealFeeMonthlyNok: Number(rawInputs.mealFeeMonthlyNok),
    zoneMaksprisMonthlyNok: toInt('zoneMaksprisMonthlyNok'),
    baseFullTimeMonthlyNok: toInt('baseFullTimeMonthlyNok'),
    incomeCapBinding: Boolean(o.incomeCapBinding),
    incomeBelowKjernetid: Boolean(o.incomeBelowKjernetid),
    child1CohortEligible: Boolean(o.child1CohortEligible),
    child2CohortEligible: Boolean(o.child2CohortEligible),
    child1QualifiesKjernetid: Boolean(o.child1QualifiesKjernetid),
    child2QualifiesKjernetid: Boolean(o.child2QualifiesKjernetid),
    hasThirdPlusChild: Boolean(o.hasThirdPlusChild),
    activeKjernetidLimitNok: toInt('activeKjernetidLimitNok'),
    activeKjernetidMaxBirthYear: toInt('activeKjernetidMaxBirthYear'),
    child1TuitionMonthlyNok: toInt('child1TuitionMonthlyNok'),
    child2TuitionMonthlyNok: toInt('child2TuitionMonthlyNok'),
    tuitionMonthlyNok: toInt('tuitionMonthlyNok'),
    mealMonthlyNok: toInt('mealMonthlyNok'),
    totalMonthlyNok: toInt('totalMonthlyNok'),
    tuitionAnnualNok: toInt('tuitionAnnualNok'),
    mealAnnualNok: toInt('mealAnnualNok'),
    totalAnnualNok: toInt('totalAnnualNok'),
    totalSavingsMonthlyNok: toInt('totalSavingsMonthlyNok'),
    totalSavingsAnnualNok: toInt('totalSavingsAnnualNok')
  };
}

function computeNoBarnehage(input = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(input, COMPUTE_INPUT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'input'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(err.message || 'invalid-object');
  }

  const hasPeriod = Object.hasOwn(input, 'period');
  const hasDate = Object.hasOwn(input, 'evaluationDate') || Object.hasOwn(options, 'evaluationDate');
  const inputPeriod = hasPeriod ? input.period : DEFAULT_STATE.period;
  if (!VALID_PERIODS.includes(inputPeriod)) {
    return failResult('invalid-period', 'period');
  }

  const fallbackDate = inputPeriod === '2026-p1' ? DEFAULT_EVALUATION_DATE_P1 : DEFAULT_EVALUATION_DATE_P2;
  const dateRes = CK.resolveEvaluationDateStrict(input.evaluationDate, options.evaluationDate, fallbackDate);
  if (!dateRes.ok) {
    return failResult(dateRes.reason || 'invalid-evaluation-date', 'evaluationDate');
  }

  const derivedPeriod = dateRes.date < '2026-08-01' ? '2026-p1' : '2026-p2';
  if (hasPeriod && hasDate && inputPeriod !== derivedPeriod) {
    return failResult('period-date-mismatch', 'period');
  }
  const effectivePeriod = hasDate ? derivedPeriod : inputPeriod;

  const municipalityZone = Object.hasOwn(input, 'municipalityZone') ? input.municipalityZone : DEFAULT_STATE.municipalityZone;
  if (!VALID_ZONES.includes(municipalityZone)) {
    return failResult('invalid-municipalityZone', 'municipalityZone');
  }

  const readStrictField = (key, min, max, fallback) => {
    if (!Object.hasOwn(input, key)) return { ok: true, value: String(fallback) };
    const v = parseIntStrict(input[key], { min, max });
    if (v === null) return { ok: false, errorField: key };
    return { ok: true, value: String(v) };
  };

  const incR = readStrictField('householdIncomeNok', 0, MAX_INCOME_NOK, DEFAULT_STATE.householdIncomeNok);
  if (!incR.ok) return failResult('invalid-householdIncomeNok', 'householdIncomeNok');
  const chR = readStrictField('childCount', MIN_CHILD_COUNT, MAX_CHILD_COUNT, DEFAULT_STATE.childCount);
  if (!chR.ok) return failResult('invalid-childCount', 'childCount');
  const y1R = readStrictField('child1BirthYear', MIN_BIRTH_YEAR, MAX_BIRTH_YEAR, DEFAULT_STATE.child1BirthYear);
  if (!y1R.ok) return failResult('invalid-child1BirthYear', 'child1BirthYear');
  const y2R = readStrictField('child2BirthYear', MIN_BIRTH_YEAR, MAX_BIRTH_YEAR, DEFAULT_STATE.child2BirthYear);
  if (!y2R.ok) return failResult('invalid-child2BirthYear', 'child2BirthYear');
  const hR = readStrictField('hoursPerWeek', MIN_HOURS_PER_WEEK, MAX_HOURS_PER_WEEK, DEFAULT_STATE.hoursPerWeek);
  if (!hR.ok) return failResult('invalid-hoursPerWeek', 'hoursPerWeek');
  const mealR = readStrictField('mealFeeMonthlyNok', 0, MAX_MEAL_FEE_NOK, DEFAULT_STATE.mealFeeMonthlyNok);
  if (!mealR.ok) return failResult('invalid-mealFeeMonthlyNok', 'mealFeeMonthlyNok');

  const engineInput = {
    municipalityZone,
    householdIncomeNok: incR.value,
    childCount: chR.value,
    child1BirthYear: y1R.value,
    child2BirthYear: y2R.value,
    hoursPerWeek: hR.value,
    mealFeeMonthlyNok: mealR.value
  };

  const res = kitEngine.evaluate(engineInput, { evaluationDate: dateRes.date });
  return formatEngineOutput(res, dateRes.date, effectivePeriod, engineInput);
}

function evaluateRuntimeWithDrafts(state = {}, drafts = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(state, RUNTIME_STATE_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'state'
    });
    CK.assertPlainObjectKeys(drafts, RUNTIME_DRAFT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'drafts'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(err.message || 'invalid-runtime-object');
  }

  let normalized;
  try {
    normalized = normalizeStateRuntime(state);
  } catch (err) {
    return failResult(err.message || 'invalid-state');
  }

  const merged = { ...normalized };
  for (const key of RUNTIME_DRAFT_ALLOWED_KEYS) {
    if (Object.hasOwn(drafts, key)) {
      merged[key] = drafts[key];
    }
  }

  return computeNoBarnehage(merged, options);
}

return Object.freeze({
  LAW_META,
  isLawReviewDue,
  MAX_INCOME_NOK,
  MIN_CHILD_COUNT,
  MAX_CHILD_COUNT,
  MIN_BIRTH_YEAR,
  MAX_BIRTH_YEAR,
  MIN_HOURS_PER_WEEK,
  MAX_HOURS_PER_WEEK,
  MAX_MEAL_FEE_NOK,
  KJERNETID_LIMIT_P1,
  KJERNETID_LIMIT_P2,
  VALID_PERIODS,
  VALID_ZONES,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtNok,
  fmtSignedNok,
  parseIntStrict,
  parseNokStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHashStatus,
  parseScenarioHash,
  computeNoBarnehage,
  evaluateRuntimeWithDrafts
});
})();

if (typeof module !== 'undefined') {
  module.exports = NoBarnehageCalc;
}
