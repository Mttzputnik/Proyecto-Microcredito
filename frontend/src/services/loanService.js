import client from "../api/client";

export const loanService = {
  async list({ status, page = 1, limit = 20 } = {}) {
    const response = await client.get("/prestamos", { params: { status, page, limit } });
    return response.data;
  },
  async listApplicationsPendingFormalization() {
    const response = await client.get("/prestamos/solicitudes-pendientes-formalizacion");
    return response.data.data;
  },
  async getById(id) {
    const response = await client.get(`/prestamos/${id}`);
    return response.data.data;
  },
  async formalize(applicationId) {
    const response = await client.post("/prestamos", { applicationId });
    return response.data.data;
  },
  async disburse(id, disbursementDate) {
    const response = await client.post(`/prestamos/${id}/desembolso`, disbursementDate ? { disbursementDate } : {});
    return response.data.data;
  },
  async registerPayment(id, payload) {
    const response = await client.post(`/prestamos/${id}/pagos`, payload);
    return response.data.data;
  },
  async listArrears() {
    const response = await client.get("/prestamos/mora");
    return response.data.data;
  },
  async listArrearsAlerts() {
    const response = await client.get("/prestamos/alertas");
    return response.data.data;
  },
  async markAlertRead(id) {
    const response = await client.patch(`/prestamos/alertas/${id}/leida`);
    return response.data.data;
  },
  async registerCollectionAction(id, payload) {
    const response = await client.post(`/prestamos/${id}/gestiones-cobro`, payload);
    return response.data.data;
  },
  async listRestructuringPolicies() {
    const response = await client.get("/prestamos/politicas-reestructuracion");
    return response.data.data;
  },
  async createRestructuringPolicy(payload) {
    const response = await client.post("/prestamos/politicas-reestructuracion", payload);
    return response.data.data;
  },
  async listRestructurings() {
    const response = await client.get("/prestamos/reestructuraciones");
    return response.data.data;
  },
  async createRestructuring(loanId, payload) {
    const response = await client.post(`/prestamos/${loanId}/reestructuraciones`, payload);
    return response.data.data;
  },
  async decideRestructuring(id, payload) {
    const response = await client.patch(`/prestamos/reestructuraciones/${id}/decision`, payload);
    return response.data.data;
  },
  async acceptRestructuring(id, payload) {
    const response = await client.post(`/prestamos/reestructuraciones/${id}/aceptacion`, payload);
    return response.data.data;
  },
  async refreshArrears(id) {
    const response = await client.post(`/prestamos/${id}/actualizar-mora`);
    return response.data.data;
  },
};
