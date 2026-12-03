import client from "../api/client";

export const loanService = {
  async list({ status, page = 1, limit = 20 } = {}) {
    const response = await client.get("/loans", { params: { status, page, limit } });
    return response.data;
  },
  async getById(id) {
    const response = await client.get(`/loans/${id}`);
    return response.data.data;
  },
  async formalize(applicationId) {
    const response = await client.post("/loans", { applicationId });
    return response.data.data;
  },
  async disburse(id, disbursementDate) {
    const response = await client.post(`/loans/${id}/desembolso`, disbursementDate ? { disbursementDate } : {});
    return response.data.data;
  },
  async registerPayment(id, payload) {
    const response = await client.post(`/loans/${id}/pagos`, payload);
    return response.data.data;
  },
  async listArrears() {
    const response = await client.get("/loans/mora");
    return response.data.data;
  },
  async listArrearsAlerts() {
    const response = await client.get("/loans/alertas");
    return response.data.data;
  },
  async markAlertRead(id) {
    const response = await client.patch(`/loans/alertas/${id}/read`);
    return response.data.data;
  },
  async registerCollectionAction(id, payload) {
    const response = await client.post(`/loans/${id}/gestiones-cobro`, payload);
    return response.data.data;
  },
  async listRestructuringPolicies() {
    const response = await client.get("/loans/politicas-reestructuracion");
    return response.data.data;
  },
  async createRestructuringPolicy(payload) {
    const response = await client.post("/loans/politicas-reestructuracion", payload);
    return response.data.data;
  },
  async listRestructurings() {
    const response = await client.get("/loans/reestructuraciones");
    return response.data.data;
  },
  async createRestructuring(loanId, payload) {
    const response = await client.post(`/loans/${loanId}/reestructuraciones`, payload);
    return response.data.data;
  },
  async decideRestructuring(id, payload) {
    const response = await client.patch(`/loans/reestructuraciones/${id}/decision`, payload);
    return response.data.data;
  },
  async acceptRestructuring(id, payload) {
    const response = await client.post(`/loans/reestructuraciones/${id}/accept`, payload);
    return response.data.data;
  },
  async refreshArrears(id) {
    const response = await client.post(`/loans/${id}/actualizar-mora`);
    return response.data.data;
  },
};
