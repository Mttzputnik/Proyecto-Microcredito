import client from "../api/client";

export const riskService = {
  async getApplicationForReview(id) {
    const [applicationResponse, evaluationsResponse, historyResponse] = await Promise.all([
      client.get(`/solicitudes/${id}`),
      client.get(`/solicitudes/${id}/evaluaciones`),
      client.get(`/solicitudes/${id}/historial`)
    ]);
    return {
      ...applicationResponse.data.data,
      evaluations: evaluationsResponse.data.data ?? [],
      auditHistory: historyResponse.data.data ?? []
    };
  },
  async runEvaluation(applicationId) {
    const response = await client.post(`/solicitudes/${applicationId}/evaluaciones`, {});
    return response.data.data;
  },
  async saveDecision({ applicationId, outcome, justification, conditions }) {
    const response = await client.patch(`/solicitudes/${applicationId}/estado`, {
      status: outcome, justification, ...(conditions ? { conditions } : {})
    });
    return response.data.data;
  },
  async verifyConditionalApproval(applicationId, { notes }) {
    const response = await client.patch(`/solicitudes/${applicationId}/aprobacion-condicionada/verificar`, { notes });
    return response.data.data;
  },
  async verifyResidence(applicationId, { verified, notes }) {
    const response = await client.post(`/solicitudes/${applicationId}/verificaciones/residencia`, { verified, notes });
    return response.data.data;
  }
};
