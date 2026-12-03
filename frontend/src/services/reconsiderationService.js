import client from "../api/client";

export const reconsiderationService = {
  async submit(payload) {
    const response = await client.post("/reconsideraciones", payload);
    if (!response.data?.success || !response.data?.data?.id) {
      throw new Error("El servidor no confirmó la reconsideración.");
    }
    return response.data.data;
  },
  async listAssigned() {
    const response = await client.get("/reconsideraciones/asignadas");
    return response.data.data;
  },
  async downloadDocument(reconsiderationId, documentId) {
    const response = await client.get(`/reconsideraciones/asignadas/${reconsiderationId}/documentos/${documentId}`, {
      responseType: "blob",
    });
    return response.data;
  },
  async decide(id, payload) {
    const response = await client.patch(`/reconsideraciones/${id}/decision`, payload);
    return response.data.data;
  },
};
