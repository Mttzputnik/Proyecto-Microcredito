import test from "node:test";
import assert from "node:assert/strict";
import { extractPreviousDelinquencies } from "../src/domain/internalHistory.js";

test("identifica cuotas saldadas después del vencimiento y calcula días calendario", () => {
  const loans = [{
    id: "loan-1",
    loanNumber: "MC-001",
    paymentSchedules: [
      { dueDate: "2026-07-01T00:00:00.000Z", paidAt: "2026-07-12T10:00:00.000Z", totalDue: 100, paidAmount: 100, status: "PAID" },
      { dueDate: "2026-07-10T00:00:00.000Z", paidAt: "2026-07-10T18:00:00.000Z", totalDue: 100, paidAmount: 100, status: "PAID" },
      { dueDate: "2026-07-01T00:00:00.000Z", paidAt: null, totalDue: 100, paidAmount: 0, status: "OVERDUE" },
      { dueDate: "2026-07-01T00:00:00.000Z", paidAt: "2026-07-15T00:00:00.000Z", totalDue: 100, paidAmount: 40, status: "PARTIAL" }
    ]
  }];

  assert.deepEqual(extractPreviousDelinquencies(loans), [{
    loanId: "loan-1",
    loanNumber: "MC-001",
    dueDate: "2026-07-01T00:00:00.000Z",
    settledAt: "2026-07-12T10:00:00.000Z",
    daysLate: 11
  }]);
});

test("devuelve una lista vacía cuando no existen antecedentes", () => {
  assert.deepEqual(extractPreviousDelinquencies([]), []);
});


test("ordena las moras saldadas desde la más reciente", () => {
  const loans = [
    {
      id: "loan-1",
      loanNumber: "MC-001",
      paymentSchedules: [{
        dueDate: "2026-07-01T00:00:00.000Z",
        paidAt: "2026-07-15T00:00:00.000Z",
        totalDue: 100,
        paidAmount: 100,
        status: "PAID"
      }]
    },
    {
      id: "loan-2",
      loanNumber: "MC-002",
      paymentSchedules: [{
        dueDate: "2026-08-01T00:00:00.000Z",
        paidAt: "2026-08-20T00:00:00.000Z",
        totalDue: 100,
        paidAmount: 100,
        status: "PAID"
      }]
    }
  ];

  const result = extractPreviousDelinquencies(loans);
  assert.equal(result.length, 2);
  assert.equal(result[0].loanNumber, "MC-002");
  assert.equal(result[1].loanNumber, "MC-001");
});
