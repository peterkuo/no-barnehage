'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof NoBarnehageCalc !== 'undefined' ? NoBarnehageCalc : null);

if (!calcMod) {
  throw new Error('NoBarnehageCalc (calc.js) must be loaded before app.js');
}

const {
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
  encodeScenarioHash,
  parseScenarioHashStatus,
  evaluateRuntimeWithDrafts
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  // R266 guardrail: every derived output node (including traceRuleVal) retracts to '—' on invalid state/draft/hash.
  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'barUndiscountedVal', 'barDiscountVal', 'barTuitionVal', 'barMealVal',
    'tuitionMonthlyOut', 'tuitionMonthlySub',
    'annualTotalOut', 'annualTotalSub',
    'mealMonthlyOut', 'mealMonthlySub',
    'savingsAnnualOut', 'savingsAnnualSub',
    'child1Out', 'child1Sub',
    'child2Out', 'child2Sub',
    'traceRuleVal'
  ]);

  // Strict non-clamping storage normalizer: out-of-range or malformed values fall back to DEFAULT_STATE.
  function safeStorageNormalize(raw) {
    const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const validInt = (v, min, max, fb) =>
      typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max ? v : fb;
    return {
      period: VALID_PERIODS.includes(obj.period) ? obj.period : DEFAULT_STATE.period,
      municipalityZone: VALID_ZONES.includes(obj.municipalityZone) ? obj.municipalityZone : DEFAULT_STATE.municipalityZone,
      householdIncomeNok: validInt(obj.householdIncomeNok, 0, MAX_INCOME_NOK, DEFAULT_STATE.householdIncomeNok),
      childCount: validInt(obj.childCount, MIN_CHILD_COUNT, MAX_CHILD_COUNT, DEFAULT_STATE.childCount),
      child1BirthYear: validInt(obj.child1BirthYear, MIN_BIRTH_YEAR, MAX_BIRTH_YEAR, DEFAULT_STATE.child1BirthYear),
      child2BirthYear: validInt(obj.child2BirthYear, MIN_BIRTH_YEAR, MAX_BIRTH_YEAR, DEFAULT_STATE.child2BirthYear),
      hoursPerWeek: validInt(obj.hoursPerWeek, MIN_HOURS_PER_WEEK, MAX_HOURS_PER_WEEK, DEFAULT_STATE.hoursPerWeek),
      mealFeeMonthlyNok: validInt(obj.mealFeeMonthlyNok, 0, MAX_MEAL_FEE_NOK, DEFAULT_STATE.mealFeeMonthlyNok)
    };
  }

  function preserveUiState(s) {
    return s;
  }

  const stateSchema = CalculatorKit.createStrictStateSchema({
    period: { type: 'enum', options: [...VALID_PERIODS], default: DEFAULT_STATE.period },
    municipalityZone: { type: 'enum', options: [...VALID_ZONES], default: DEFAULT_STATE.municipalityZone },
    householdIncomeNok: { type: 'int', min: 0, max: MAX_INCOME_NOK, default: DEFAULT_STATE.householdIncomeNok, v2String: true },
    childCount: { type: 'int', min: MIN_CHILD_COUNT, max: MAX_CHILD_COUNT, default: DEFAULT_STATE.childCount },
    child1BirthYear: { type: 'int', min: MIN_BIRTH_YEAR, max: MAX_BIRTH_YEAR, default: DEFAULT_STATE.child1BirthYear },
    child2BirthYear: { type: 'int', min: MIN_BIRTH_YEAR, max: MAX_BIRTH_YEAR, default: DEFAULT_STATE.child2BirthYear },
    hoursPerWeek: { type: 'int', min: MIN_HOURS_PER_WEEK, max: MAX_HOURS_PER_WEEK, default: DEFAULT_STATE.hoursPerWeek },
    mealFeeMonthlyNok: { type: 'int', min: 0, max: MAX_MEAL_FEE_NOK, default: DEFAULT_STATE.mealFeeMonthlyNok, v2String: true }
  }, {
    normalizeState: safeStorageNormalize
  });

  const PRESET_BTN_MAP = [
    ['standard1Child', 'presetStandardBtn'],
    ['rural2Children', 'presetRural2Btn'],
    ['lowIncome6PctKjernetid', 'presetLowIncomeBtn'],
    ['tiltakssonenFree', 'presetTiltakBtn']
  ];

  function statesMatch(a, b) {
    return a.period === b.period &&
      a.municipalityZone === b.municipalityZone &&
      a.householdIncomeNok === b.householdIncomeNok &&
      a.childCount === b.childCount &&
      a.child1BirthYear === b.child1BirthYear &&
      a.child2BirthYear === b.child2BirthYear &&
      a.hoursPerWeek === b.hoursPerWeek &&
      a.mealFeeMonthlyNok === b.mealFeeMonthlyNok;
  }

  let activeHashError = null;
  const initHashStatus = parseScenarioHashStatus(location.hash);
  if (initHashStatus.status === 'invalid') {
    activeHashError = initHashStatus.reason || 'invalid-hash';
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try {
          history.replaceState(history.state, '', location.pathname + location.search);
        } catch {
          // Ignore file:// or restricted origin replaceState limitations
        }
      }
    }
  }

  const workbench = CalculatorKit.mountCalculatorWorkbench({
    appId: 'no-barnehage',
    release: typeof RELEASE === 'string' ? RELEASE : '',
    ids: {
      shareBtn: 'shareBtn',
      copySummaryBtn: 'copySummary',
      exportCsvBtn: 'exportCsvBtn',
      printBtn: 'printBtn',
      resetBtn: 'resetBtn'
    },
    messages,
    matchLanguage,
    detectLanguage,
    stateSchema,
    normalizeState: preserveUiState,
    csvFilename: res => `${res.ruleSetId}.csv`,
    parseHashState: () => {
      const h = parseScenarioHashStatus(location.hash);
      return h.status === 'valid' ? h.state : null;
    },
    isLawReviewDue,
    inputs: [
      {
        id: 'incomeInput',
        field: 'householdIncomeNok',
        parse: raw => {
          clearHashErrorOnUserAction();
          const value = parseNokStrict(raw, { minNok: 0, maxNok: MAX_INCOME_NOK });
          return value === null ? { ok: false } : { ok: true, value };
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'incomeDown',
        stepUpId: 'incomeUp',
        stepDelta: 25000,
        stepMin: 0,
        stepMax: MAX_INCOME_NOK
      },
      {
        id: 'childCountInput',
        field: 'childCount',
        parse: raw => {
          clearHashErrorOnUserAction();
          const value = parseIntStrict(raw, { min: MIN_CHILD_COUNT, max: MAX_CHILD_COUNT });
          return value === null ? { ok: false } : { ok: true, value };
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'childDown',
        stepUpId: 'childUp',
        stepDelta: 1,
        stepMin: MIN_CHILD_COUNT,
        stepMax: MAX_CHILD_COUNT
      },
      {
        id: 'child1BirthYearInput',
        field: 'child1BirthYear',
        parse: raw => {
          clearHashErrorOnUserAction();
          const value = parseIntStrict(raw, { min: MIN_BIRTH_YEAR, max: MAX_BIRTH_YEAR });
          return value === null ? { ok: false } : { ok: true, value };
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'y1Down',
        stepUpId: 'y1Up',
        stepDelta: 1,
        stepMin: MIN_BIRTH_YEAR,
        stepMax: MAX_BIRTH_YEAR
      },
      {
        id: 'child2BirthYearInput',
        field: 'child2BirthYear',
        parse: raw => {
          clearHashErrorOnUserAction();
          const value = parseIntStrict(raw, { min: MIN_BIRTH_YEAR, max: MAX_BIRTH_YEAR });
          return value === null ? { ok: false } : { ok: true, value };
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'y2Down',
        stepUpId: 'y2Up',
        stepDelta: 1,
        stepMin: MIN_BIRTH_YEAR,
        stepMax: MAX_BIRTH_YEAR
      },
      {
        id: 'hoursPerWeekInput',
        field: 'hoursPerWeek',
        parse: raw => {
          clearHashErrorOnUserAction();
          const value = parseIntStrict(raw, { min: MIN_HOURS_PER_WEEK, max: MAX_HOURS_PER_WEEK });
          return value === null ? { ok: false } : { ok: true, value };
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'hoursDown',
        stepUpId: 'hoursUp',
        stepDelta: 5,
        stepMin: MIN_HOURS_PER_WEEK,
        stepMax: MAX_HOURS_PER_WEEK
      },
      {
        id: 'mealFeeInput',
        field: 'mealFeeMonthlyNok',
        parse: raw => {
          clearHashErrorOnUserAction();
          const value = parseNokStrict(raw, { minNok: 0, maxNok: MAX_MEAL_FEE_NOK });
          return value === null ? { ok: false } : { ok: true, value };
        },
        formatDisplay: val => String(val),
        formatFocus: val => String(val),
        stepDownId: 'mealDown',
        stepUpId: 'mealUp',
        stepDelta: 50,
        stepMin: 0,
        stepMax: MAX_MEAL_FEE_NOK
      }
    ],
    renderView({ state, drafts, hasDraftError, t, lang }) {
      const draftKeys = Object.keys(drafts);
      const activeLang = lang || 'nb';

      const setPressed = (id, cond) => {
        const b = el(id);
        if (b) b.setAttribute('aria-pressed', String(!activeHashError && cond));
      };
      setPressed('periodP2Btn', state.period === '2026-p2');
      setPressed('periodP1Btn', state.period === '2026-p1');
      setPressed('zone14Btn', state.municipalityZone === 'zone_1_4');
      setPressed('zone56Btn', state.municipalityZone === 'zone_5_6');
      setPressed('zoneTiltakBtn', state.municipalityZone === 'tiltakssonen');

      const y2Field = el('child2BirthYearField');
      const isSingleChild = state.childCount < 2;
      if (y2Field) y2Field.classList.toggle('is-muted', isSingleChild);
      for (const id of ['child2BirthYearInput', 'y2Down', 'y2Up']) {
        const n = el(id);
        if (n) n.disabled = isSingleChild;
      }

      for (const [presetKey, btnId] of PRESET_BTN_MAP) {
        const btn = el(btnId);
        if (btn) {
          const active = !activeHashError && draftKeys.length === 0 && statesMatch(state, SCENARIO_PRESETS[presetKey]);
          btn.setAttribute('aria-pressed', String(active));
        }
      }

      const targetThreshold = state.period === '2026-p1' ? KJERNETID_LIMIT_P1 - 1 : KJERNETID_LIMIT_P2 - 1;
      const set692kBtn = el('set692kBtn');
      if (set692kBtn) {
        const hasOtherDraft = draftKeys.some(k => k !== 'householdIncomeNok');
        const alreadyAt = !activeHashError && !Object.hasOwn(drafts, 'householdIncomeNok') && state.householdIncomeNok === targetThreshold;
        set692kBtn.disabled = hasOtherDraft || alreadyAt;
        set692kBtn.textContent = activeLang === 'en'
          ? `Set ${targetThreshold.toLocaleString('en-US')}`
          : `Sett ${String(targetThreshold).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`;
      }

      const previousInvalid = document.querySelector('input[aria-invalid]');
      if (previousInvalid) {
        previousInvalid.removeAttribute('aria-invalid');
        previousInvalid.removeAttribute('aria-describedby');
      }
      const existingErr = el('fieldError');

      const pill = el('statusPill');
      const banner = el('insightBanner');
      const heroOut = el('heroTotalOut');
      const barUndiscountedFill = el('barUndiscountedFill');
      const barDiscountFill = el('barDiscountFill');
      const barTuitionFill = el('barTuitionFill');
      const barMealFill = el('barMealFill');

      const retractAll = (errMsg, badInput = null, isHashErr = false) => {
        if (badInput) {
          const errorNode = existingErr || document.createElement('small');
          errorNode.id = 'fieldError';
          errorNode.className = 'field-error';
          errorNode.setAttribute('role', 'alert');
          errorNode.textContent = errMsg;
          badInput.closest('.field').append(errorNode);
          badInput.setAttribute('aria-invalid', 'true');
          badInput.setAttribute('aria-describedby', errorNode.id);
        } else if (existingErr) {
          existingErr.remove();
        }

        heroOut.classList.add('muted-hero');
        for (const id of DERIVED_OUTPUT_IDS) {
          const node = el(id);
          if (node) node.textContent = '—';
        }
        for (const fill of [barUndiscountedFill, barDiscountFill, barTuitionFill, barMealFill]) {
          if (fill) fill.style.width = '0%';
        }
        if (pill) {
          pill.setAttribute('data-status', 'danger');
          pill.textContent = isHashErr ? t.statusHashError : t.statusInvalid;
        }
        if (banner) {
          banner.className = 'insight-banner is-danger';
          banner.textContent = isHashErr ? t.insightHashError : t.insightInvalid;
        }
        return { ok: false, actionsAllowed: false };
      };

      if (activeHashError) {
        return retractAll(t.statusHashError, null, true);
      }

      const evalRes = evaluateRuntimeWithDrafts(state, drafts);
      if (hasDraftError || !evalRes.ok) {
        const fieldMap = {
          householdIncomeNok: ['incomeInput', t.errIncome],
          childCount: ['childCountInput', t.errChildCount],
          child1BirthYear: ['child1BirthYearInput', t.errBirthYear],
          child2BirthYear: ['child2BirthYearInput', t.errBirthYear],
          hoursPerWeek: ['hoursPerWeekInput', t.errHours],
          mealFeeMonthlyNok: ['mealFeeInput', t.errMeal]
        };
        const badKey = evalRes.errorField || draftKeys[0] || 'householdIncomeNok';
        const [inputId, msg] = fieldMap[badKey] || ['incomeInput', t.errIncome];
        return retractAll(msg, el(inputId), false);
      }

      if (existingErr) existingErr.remove();
      heroOut.classList.remove('muted-hero');

      const f = v => fmtNok(v, activeLang);
      const fs = v => fmtSignedNok(v, activeLang);

      el('heroTotalOut').textContent = `${f(evalRes.totalMonthlyNok)}${t.heroPerMonthSuffix}`;
      el('heroSubOut').textContent = t.heroSubTemplate
        .replaceAll('{annual}', f(evalRes.totalAnnualNok))
        .replaceAll('{tuition}', f(evalRes.tuitionMonthlyNok))
        .replaceAll('{meal}', f(evalRes.mealMonthlyNok));

      const undiscountedMoBig = BigInt(evalRes.zoneMaksprisMonthlyNok) * BigInt(evalRes.childCount);
      const undiscountedMo = Number(undiscountedMoBig);
      const maxBar = Math.max(1, undiscountedMo, evalRes.totalMonthlyNok, evalRes.mealMonthlyNok);
      const pct = v => `${Math.min(100, Math.round((v / maxBar) * 1000) / 10)}%`;

      barUndiscountedFill.style.width = pct(undiscountedMo);
      barDiscountFill.style.width = pct(evalRes.totalSavingsMonthlyNok);
      barTuitionFill.style.width = pct(evalRes.tuitionMonthlyNok);
      barMealFill.style.width = pct(evalRes.mealMonthlyNok);

      el('barUndiscountedVal').textContent = f(undiscountedMoBig);
      el('barDiscountVal').textContent = evalRes.totalSavingsMonthlyNok > 0 ? fs(-evalRes.totalSavingsMonthlyNok) : f(0);
      el('barTuitionVal').textContent = f(evalRes.tuitionMonthlyNok);
      el('barMealVal').textContent = f(evalRes.mealMonthlyNok);

      el('tuitionMonthlyOut').textContent = f(evalRes.tuitionMonthlyNok);
      el('tuitionMonthlySub').textContent = t.tuitionSubTemplate
        .replaceAll('{makspris}', f(evalRes.zoneMaksprisMonthlyNok))
        .replaceAll('{hours}', String(evalRes.hoursPerWeek));

      el('annualTotalOut').textContent = f(evalRes.totalAnnualNok);
      el('annualTotalSub').textContent = t.annualSubTemplate
        .replaceAll('{tuitionYr}', f(evalRes.tuitionAnnualNok))
        .replaceAll('{mealYr}', f(evalRes.mealAnnualNok));

      el('mealMonthlyOut').textContent = f(evalRes.mealMonthlyNok);
      el('mealMonthlySub').textContent = t.mealSubTemplate
        .replaceAll('{children}', String(evalRes.childCount))
        .replaceAll('{perChild}', f(evalRes.mealFeeMonthlyNok));

      el('savingsAnnualOut').textContent = f(evalRes.totalSavingsAnnualNok);
      el('savingsAnnualSub').textContent = t.savingsSubTemplate
        .replaceAll('{monthly}', f(evalRes.totalSavingsMonthlyNok));

      el('child1Out').textContent = f(evalRes.child1TuitionMonthlyNok);
      el('child1Sub').textContent = evalRes.municipalityZone === 'tiltakssonen'
        ? t.childFreeNote
        : (evalRes.child1QualifiesKjernetid ? t.childKjernetidTag : t.childStandardTag);

      el('child2Out').textContent = evalRes.childCount >= 2 ? f(evalRes.child2TuitionMonthlyNok) : '—';
      el('child2Sub').textContent = evalRes.childCount < 2
        ? t.childNotUsed
        : (evalRes.municipalityZone === 'tiltakssonen'
          ? t.childFreeNote
          : (evalRes.child2QualifiesKjernetid ? t.childKjernetidTag : t.childStandardTag));

      el('traceRuleVal').textContent = evalRes.ruleSetId;

      const anyKjernetid = evalRes.child1QualifiesKjernetid || evalRes.child2QualifiesKjernetid;
      const crossover = evalRes.municipalityZone === 'zone_5_6' ? 128333 : 220000;

      if (evalRes.municipalityZone === 'tiltakssonen') {
        pill.setAttribute('data-status', 'ok');
        pill.textContent = t.statusTiltak;
        banner.className = 'insight-banner is-ok';
        banner.textContent = t.insightTiltak.replaceAll('{meal}', f(evalRes.mealMonthlyNok));
      } else if (evalRes.incomeCapBinding && anyKjernetid) {
        pill.setAttribute('data-status', 'ok');
        pill.textContent = t.statusCapAndKjernetid;
        banner.className = 'insight-banner is-ok';
        banner.textContent = t.insightCapAndKjernetid.replaceAll('{limit}', f(evalRes.activeKjernetidLimitNok));
      } else if (evalRes.incomeCapBinding) {
        pill.setAttribute('data-status', 'ok');
        pill.textContent = t.statusCapOnly;
        banner.className = 'insight-banner is-ok';
        banner.textContent = t.insightCapOnly
          .replaceAll('{base}', f(evalRes.baseFullTimeMonthlyNok))
          .replaceAll('{crossover}', f(crossover));
      } else if (anyKjernetid) {
        pill.setAttribute('data-status', 'ok');
        pill.textContent = t.statusKjernetidOnly;
        banner.className = 'insight-banner is-ok';
        banner.textContent = t.insightKjernetidOnly
          .replaceAll('{limit}', f(evalRes.activeKjernetidLimitNok))
          .replaceAll('{maxYear}', String(evalRes.activeKjernetidMaxBirthYear));
      } else if (evalRes.childCount >= 2) {
        pill.setAttribute('data-status', 'info');
        pill.textContent = t.statusSiblingOnly;
        banner.className = 'insight-banner is-info';
        banner.textContent = t.insightSiblingOnly.replaceAll('{c2}', f(evalRes.child2TuitionMonthlyNok));
      } else {
        pill.setAttribute('data-status', 'info');
        pill.textContent = t.statusStandard;
        banner.className = 'insight-banner is-info';
        banner.textContent = t.insightStandard
          .replaceAll('{makspris}', f(evalRes.zoneMaksprisMonthlyNok))
          .replaceAll('{limit}', f(evalRes.activeKjernetidLimitNok))
          .replaceAll('{maxYear}', String(evalRes.activeKjernetidMaxBirthYear));
      }

      return evalRes;
    },
    buildSharePayload({ state, evalResult: res, includePrivateScenario, isShareAction, t, lang }) {
      const activeLang = lang || 'nb';
      const isHttp = typeof window !== 'undefined' && /^https?:$/.test(window.location?.protocol || '');
      const cleanUrl = isHttp ? `${window.location.origin}${window.location.pathname}` : '';

      // Privacy-first default Share: when opt-in is OFF, share ONLY clean title + clean URL (zero income/family details).
      if (isShareAction && !includePrivateScenario) {
        return {
          title: document.title,
          text: document.title,
          url: cleanUrl || undefined,
          copyText: cleanUrl || document.title,
          copiedMessage: t.copiedLink || t.copied
        };
      }

      const f = v => fmtNok(v, activeLang);
      const zoneNames = activeLang === 'en'
        ? { zone_1_4: 'Zone 1–4', zone_5_6: 'Zone 5–6', tiltakssonen: 'Tiltakssonen' }
        : { zone_1_4: 'Sone 1–4', zone_5_6: 'Sone 5–6', tiltakssonen: 'Tiltakssonen' };
      const periodNames = activeLang === 'en'
        ? { '2026-p2': 'Aug–Dec 2026', '2026-p1': 'Jan–Jul 2026' }
        : { '2026-p2': 'Aug–des 2026', '2026-p1': 'Jan–jul 2026' };

      const summary = t.summaryTemplate
        .replaceAll('{period}', periodNames[res.period] || res.period)
        .replaceAll('{zone}', zoneNames[res.municipalityZone] || res.municipalityZone)
        .replaceAll('{children}', String(res.childCount))
        .replaceAll('{hours}', String(res.hoursPerWeek))
        .replaceAll('{income}', f(res.householdIncomeNok))
        .replaceAll('{tuition}', f(res.tuitionMonthlyNok))
        .replaceAll('{meal}', f(res.mealMonthlyNok))
        .replaceAll('{totalMo}', f(res.totalMonthlyNok))
        .replaceAll('{totalYr}', f(res.totalAnnualNok))
        .replaceAll('{savingsYr}', f(res.totalSavingsAnnualNok));

      const shareUrl = isHttp && includePrivateScenario ? `${cleanUrl}${encodeScenarioHash(state)}` : '';
      const bodyWithDisclaimer = `${summary}\n${t.disclaimerShort}`;
      const copyText = shareUrl ? `${bodyWithDisclaimer}\n${shareUrl}` : bodyWithDisclaimer;

      return {
        title: document.title,
        text: bodyWithDisclaimer,
        url: shareUrl || undefined,
        copyText,
        copiedMessage: shareUrl ? t.copiedSuccess : t.copied
      };
    },
    buildCsvRows({ evalResult: res, t }) {
      return [
        [{ kind: 'text', value: t.csvColItem }, { kind: 'text', value: t.csvColValue }, { kind: 'text', value: t.csvColUnit }],
        [{ kind: 'text', value: 'Active Rule Set' }, { kind: 'text', value: res.ruleSetId }, { kind: 'text', value: 'code' }],
        [{ kind: 'text', value: 'Evaluation Date' }, { kind: 'text', value: res.evaluationDate }, { kind: 'text', value: 'ISO-8601' }],
        [{ kind: 'text', value: 'Municipality Zone' }, { kind: 'text', value: res.municipalityZone }, { kind: 'text', value: 'SSB zone' }],
        [{ kind: 'text', value: 'Zone Makspris (Monthly)' }, { kind: 'validated-number', minor: BigInt(res.zoneMaksprisMonthlyNok), digits: 0 }, { kind: 'text', value: 'NOK/mo' }],
        [{ kind: 'text', value: '6% Income Cap Binding' }, { kind: 'text', value: res.incomeCapBinding ? 'Yes' : 'No' }, { kind: 'text', value: 'flag' }],
        [{ kind: 'text', value: 'Gratis Kjernetid Limit' }, { kind: 'validated-number', minor: BigInt(res.activeKjernetidLimitNok), digits: 0 }, { kind: 'text', value: 'NOK/yr' }],
        [{ kind: 'text', value: 'Child 1 Monthly Tuition' }, { kind: 'validated-number', minor: BigInt(res.child1TuitionMonthlyNok), digits: 0 }, { kind: 'text', value: 'NOK/mo' }],
        [{ kind: 'text', value: 'Child 2 Monthly Tuition' }, { kind: 'validated-number', minor: BigInt(res.child2TuitionMonthlyNok), digits: 0 }, { kind: 'text', value: 'NOK/mo' }],
        [{ kind: 'text', value: 'Total Monthly Tuition' }, { kind: 'validated-number', minor: BigInt(res.tuitionMonthlyNok), digits: 0 }, { kind: 'text', value: 'NOK/mo' }],
        [{ kind: 'text', value: 'Total Monthly Meal Fee (Kostpenger)' }, { kind: 'validated-number', minor: BigInt(res.mealMonthlyNok), digits: 0 }, { kind: 'text', value: 'NOK/mo' }],
        [{ kind: 'text', value: 'Total Monthly Payment' }, { kind: 'validated-number', minor: BigInt(res.totalMonthlyNok), digits: 0 }, { kind: 'text', value: 'NOK/mo' }],
        [{ kind: 'text', value: 'Annual Tuition (11 months)' }, { kind: 'validated-number', minor: BigInt(res.tuitionAnnualNok), digits: 0 }, { kind: 'text', value: 'NOK/yr' }],
        [{ kind: 'text', value: 'Annual Meal Fee (11 months)' }, { kind: 'validated-number', minor: BigInt(res.mealAnnualNok), digits: 0 }, { kind: 'text', value: 'NOK/yr' }],
        [{ kind: 'text', value: 'Annual Total (11 months)' }, { kind: 'validated-number', minor: BigInt(res.totalAnnualNok), digits: 0 }, { kind: 'text', value: 'NOK/yr' }],
        [{ kind: 'text', value: 'Annual Savings vs Full Zone Makspris' }, { kind: 'validated-number', minor: BigInt(res.totalSavingsAnnualNok), digits: 0 }, { kind: 'text', value: 'NOK/yr' }]
      ];
    }
  });

  window.addEventListener('hashchange', () => {
    const h = parseScenarioHashStatus(location.hash);
    if (h.status === 'invalid') {
      activeHashError = h.reason || 'invalid-hash';
      workbench.render();
    } else if (h.status === 'valid') {
      activeHashError = null;
      workbench.applyExternalState(h.state, { persist: false, pushToHistory: false });
    } else if (activeHashError) {
      activeHashError = null;
      workbench.applyExternalState(workbench.getState(), { persist: false, pushToHistory: false });
    }
  });

  async function drainStorageQueue() {
    for (let i = 0; i < 4; i++) {
      await Promise.resolve();
    }
    if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
      try {
        await navigator.locks.request('calculator-kit:no-barnehage.state.v2', { mode: 'exclusive' }, () => {});
      } catch {
        // Ignore restricted lock environments
      }
    }
    for (let i = 0; i < 2; i++) {
      await Promise.resolve();
    }
  }

  const clearSavedBtn = el('clearSavedBtn');
  if (clearSavedBtn) {
    clearSavedBtn.onclick = async () => {
      // 1. Drain any already-queued saveAsync so it cannot resurrect deleted keys after clear.
      await drainStorageQueue();

      let hadSavedV2 = false;
      let hasForeignLock = false;
      try {
        hadSavedV2 = localStorage.getItem('no-barnehage.state.v2') !== null;
        hasForeignLock = localStorage.getItem('no-barnehage.state.v2.lock') !== null;
        for (const k of [
          'no-barnehage.state.v1',
          'no-barnehage.state.v2',
          'no-barnehage.state.v2.mirror',
          'no-barnehage.language'
        ]) {
          localStorage.removeItem(k);
        }
      } catch {
        // Ignore restricted storage environments
      }

      clearHashErrorOnUserAction();
      if (hadSavedV2 && !hasForeignLock) {
        // 2. Synchronize internal storage controller revision back to empty baseline without writing (never when a foreign lock exists).
        workbench.applyExternalState({ ...DEFAULT_STATE }, { persist: true, pushToHistory: false, resetHistory: true });
        await drainStorageQueue();
        const recoverBtn = el('recoverStorageBtn');
        if (recoverBtn && typeof recoverBtn.onclick === 'function') {
          await recoverBtn.onclick();
        }
      } else {
        workbench.applyExternalState({ ...DEFAULT_STATE }, { persist: false, pushToHistory: false, resetHistory: true });
      }
      const lang = workbench.getLang();
      workbench.showToast((messages[lang] || messages.nb).clearedSaved);
    };
  }

  const resetBtn = el('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      clearHashErrorOnUserAction();
    }, true);
  }
  for (const stepId of ['incomeDown', 'incomeUp', 'childDown', 'childUp', 'y1Down', 'y1Up', 'y2Down', 'y2Up', 'hoursDown', 'hoursUp', 'mealDown', 'mealUp']) {
    const sBtn = el(stepId);
    if (sBtn) sBtn.addEventListener('click', clearHashErrorOnUserAction, true);
  }

  const bindToggle = (pairs, field, mergeKey) => {
    for (const [val, btnId] of pairs) {
      const btn = el(btnId);
      if (!btn) continue;
      btn.onclick = () => {
        clearHashErrorOnUserAction();
        workbench.applyMutation({
          patch: { [field]: val },
          mergeKey
        });
      };
    }
  };

  bindToggle([
    ['2026-p2', 'periodP2Btn'],
    ['2026-p1', 'periodP1Btn']
  ], 'period', 'period-switch');

  bindToggle([
    ['zone_1_4', 'zone14Btn'],
    ['zone_5_6', 'zone56Btn'],
    ['tiltakssonen', 'zoneTiltakBtn']
  ], 'municipalityZone', 'zone-switch');

  for (const [presetKey, btnId] of PRESET_BTN_MAP) {
    const btn = el(btnId);
    if (!btn) continue;
    btn.onclick = () => {
      clearHashErrorOnUserAction();
      workbench.applyExternalState(SCENARIO_PRESETS[presetKey], {
        persist: true,
        pushToHistory: true,
        historyLabel: `preset-${presetKey}`
      });
    };
  }

  const set692kBtn = el('set692kBtn');
  if (set692kBtn) {
    set692kBtn.onclick = () => {
      if (set692kBtn.disabled) return;
      clearHashErrorOnUserAction();
      const drafts = workbench.getDrafts();
      if (Object.keys(drafts).some(k => k !== 'householdIncomeNok')) return;
      if (document.activeElement && document.activeElement.id === 'incomeInput') {
        document.activeElement.blur();
      }
      const curState = workbench.getState();
      const target = curState.period === '2026-p1' ? KJERNETID_LIMIT_P1 - 1 : KJERNETID_LIMIT_P2 - 1;
      workbench.applyMutation({
        patch: { householdIncomeNok: target },
        clearFieldDrafts: ['householdIncomeNok'],
        mergeKey: 'set-kjernetid-limit'
      });
    };
  }

  globalThis.webAppCanReload = () => Object.keys(workbench.getDrafts()).length === 0;
}

if (typeof module !== 'undefined') {
  module.exports = calcMod;
}
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
