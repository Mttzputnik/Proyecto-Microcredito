import test from "node:test";
import assert from "node:assert/strict";
import { ageInYears, evaluate, RECOMMENDATIONS } from "../src/domain/evaluation.js";

const today = new Date("2026-11-12T12:00:00Z");
const applicant = { birthDate: "1990-05-20T00:00:00.000Z", monthlyIncome: 2_000_000, monthlyExpenses: 800_000, monthlyDebtPayments: 100_000 };
const application = { requestedAmount: 1_000_000, requestedTerm: 12, purpose: "EDUCATION" };
const fullPolicy = { minimumAge: 18, maximumAmount: 5_000_000, maximumTermMonths: 24, maxDebtRatio: 0.4, annualInterestRate: 24, requireVerifiedResidence: true, allowedPurposes: ["EDUCATION"], maximumSimultaneousLoans: 2 };
const completeEvidence = {
  internalHistory: { activeLoans: 0, historicalApplications: 0, previousApprovedApplications: 0, previousRejectedApplications: 0, historicalLoans: 0, hasActiveDelinquency: false },
  residenceVerification: { verified: true, notes: "Verificada", verifiedAt: today }
};
const evaluateWithCompleteEvidence = (args) => evaluate({ ...args, ...completeEvidence });

test("ageInYears respeta si ya pasó el cumpleaños", () => {
  assert.equal(ageInYears("1990-11-12T00:00:00Z", today), 36);
  assert.equal(ageInYears("1990-11-13T00:00:00Z", today), 35);
  assert.equal(ageInYears(null, today), null);
});

test("si cumple todos los límites definidos, apoya la aprobación y reporta indicadores", () => {
  const result = evaluateWithCompleteEvidence({ applicant, application, policy: fullPolicy, today });
  assert.equal(result.recommendation, RECOMMENDATIONS.SUPPORTS_APPROVAL);
  assert.ok(result.estimatedInstallment > 0);
  assert.ok(result.debtToIncomeRatio > 0 && result.debtToIncomeRatio <= 0.4);
  assert.equal(result.indicators.checks.length, 9);
  assert.ok(result.indicators.checks.every((c) => c.status === "PASS"));
  assert.equal(result.observations, null);
});

test("si falla un límite, apoya el rechazo y lo explica", () => {
  const result = evaluateWithCompleteEvidence({ applicant, application: { requestedAmount: 9_000_000, requestedTerm: 12 }, policy: fullPolicy, today });
  assert.equal(result.recommendation, RECOMMENDATIONS.SUPPORTS_REJECTION);
  assert.match(result.observations, /Monto máximo/);
});

test("una relación deuda/ingreso por encima del máximo apoya el rechazo", () => {
  const result = evaluateWithCompleteEvidence({ applicant: { ...applicant, monthlyIncome: 400_000 }, application, policy: fullPolicy, today });
  const check = result.indicators.checks.find((c) => c.code === "DEBT_RATIO");
  assert.equal(check.status, "FAIL");
  assert.equal(result.recommendation, RECOMMENDATIONS.SUPPORTS_REJECTION);
});

test("un menor de edad falla la edad mínima", () => {
  const result = evaluateWithCompleteEvidence({ applicant: { ...applicant, birthDate: "2015-01-01T00:00:00Z" }, application, policy: fullPolicy, today });
  assert.equal(result.indicators.checks.find((c) => c.code === "MINIMUM_AGE").status, "FAIL");
});

test("sin tasa en la política no se puede evaluar la deuda: revisión manual, no aprobación", () => {
  const result = evaluateWithCompleteEvidence({ applicant, application, policy: { ...fullPolicy, annualInterestRate: null }, today });
  assert.equal(result.estimatedInstallment, null);
  assert.equal(result.indicators.checks.find((c) => c.code === "DEBT_RATIO").status, "NOT_EVALUABLE");
  assert.equal(result.recommendation, RECOMMENDATIONS.MANUAL_REVIEW);
});

test("sin fecha de nacimiento no se puede evaluar la edad: revisión manual", () => {
  const result = evaluateWithCompleteEvidence({ applicant: { ...applicant, birthDate: null }, application, policy: fullPolicy, today });
  assert.equal(result.recommendation, RECOMMENDATIONS.MANUAL_REVIEW);
});

test("una política sin ningún límite no puede aprobar por sí sola", () => {
  const empty = { minimumAge: null, maximumAmount: null, maximumTermMonths: null, maxDebtRatio: null, annualInterestRate: null };
  const result = evaluateWithCompleteEvidence({ applicant, application, policy: empty, today });
  assert.equal(result.recommendation, RECOMMENDATIONS.MANUAL_REVIEW);
  assert.match(result.observations, /no define ningún límite/);
});

test("un fallo gana sobre un dato no evaluable", () => {
  const result = evaluateWithCompleteEvidence({ applicant: { ...applicant, birthDate: null }, application: { requestedAmount: 9_000_000, requestedTerm: 12 }, policy: fullPolicy, today });
  assert.equal(result.recommendation, RECOMMENDATIONS.SUPPORTS_REJECTION);
});

test("avisa cuando la capacidad mensual es negativa", () => {
  const result = evaluateWithCompleteEvidence({ applicant: { ...applicant, monthlyExpenses: 1_990_000 }, application, policy: fullPolicy, today });
  assert.ok(result.indicators.monthlyCapacity < 0);
  assert.match(result.observations, /capacidad mensual estimada es negativa/);
});


test("muestra antecedentes de mora ya saldados sin convertirlos automáticamente en rechazo", () => {
  const previousDelinquencies = [{
    loanId: "loan-previous",
    loanNumber: "MC-ANT-001",
    dueDate: "2026-07-01T00:00:00.000Z",
    settledAt: "2026-07-12T00:00:00.000Z",
    daysLate: 11
  }];
  const result = evaluate({
    applicant, application, policy: fullPolicy, today,
    ...completeEvidence,
    internalHistory: { ...completeEvidence.internalHistory, previousDelinquencies }
  });

  assert.equal(result.indicators.internalHistory.previousDelinquencyCount, 1);
  assert.deepEqual(result.indicators.internalHistory.previousDelinquencies, previousDelinquencies);
  assert.equal(result.indicators.internalHistory.hasActiveDelinquency, false);
  assert.equal(result.recommendation, RECOMMENDATIONS.SUPPORTS_APPROVAL);
});

test("falla la espera configurada usando el antecedente de mora saldada más reciente", () => {
  const result = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 30 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [
        { settledAt: "2026-10-01T00:00:00.000Z" },
        { settledAt: "2026-11-08T00:00:00.000Z" }
      ]
    }
  });
  const check = result.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD");

  assert.equal(check.status, "FAIL");
  assert.match(check.detail, /4; mínimo exigido: 30/);
  assert.equal(result.recommendation, RECOMMENDATIONS.SUPPORTS_REJECTION);
});

test("cumple la espera configurada cuando no hay mora saldada o ya pasó el mínimo", () => {
  const noHistory = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 30 }, today,
    ...completeEvidence
  });
  const elapsedMinimum = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 30 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [{ settledAt: "2026-10-13T23:59:00.000Z" }]
    }
  });

  assert.equal(noHistory.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD").status, "PASS");
  assert.equal(elapsedMinimum.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD").status, "PASS");
  assert.match(elapsedMinimum.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD").detail, /30; mínimo exigido: 30/);
});

test("la política sin espera configurada conserva los criterios existentes", () => {
  const result = evaluateWithCompleteEvidence({ applicant, application, policy: fullPolicy, today });

  assert.equal(result.indicators.checks.length, 9);
  assert.equal(result.indicators.checks.some((item) => item.code === "DELINQUENCY_WAIT_PERIOD"), false);
});

test("fechas de mora saldada no verificables no producen un cumplimiento falso", () => {
  const result = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 0 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [{ settledAt: "fecha-invalida" }]
    }
  });

  assert.equal(result.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD").status, "NOT_EVALUABLE");
});


test("la espera cumple exactamente en el límite de días configurado", () => {
  const result = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 30 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [{ settledAt: "2026-10-13T00:00:00.000Z" }]
    }
  });
  const check = result.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD");
  assert.equal(check.status, "PASS");
  assert.match(check.detail, /30; mínimo exigido: 30/);
});

test("la espera falla cuando falta un día para cumplir el mínimo", () => {
  const result = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 30 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [{ settledAt: "2026-10-14T00:00:00.000Z" }]
    }
  });
  const check = result.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD");
  assert.equal(check.status, "FAIL");
  assert.match(check.detail, /29; mínimo exigido: 30/);
});

test("una fecha futura de mora saldada requiere revisión manual", () => {
  const result = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 30 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [{ settledAt: "2026-12-01T00:00:00.000Z" }]
    }
  });
  const check = result.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD");
  assert.equal(check.status, "NOT_EVALUABLE");
  assert.equal(result.recommendation, RECOMMENDATIONS.MANUAL_REVIEW);
});

test("una espera de cero días permite una mora saldada en la fecha actual", () => {
  const result = evaluate({
    applicant, application, policy: { ...fullPolicy, minimumDelinquencyWaitDays: 0 }, today,
    ...completeEvidence,
    internalHistory: {
      ...completeEvidence.internalHistory,
      previousDelinquencies: [{ settledAt: "2026-11-12T00:00:00.000Z" }]
    }
  });
  const check = result.indicators.checks.find((item) => item.code === "DELINQUENCY_WAIT_PERIOD");
  assert.equal(check.status, "PASS");
});
