import client from "../api/client";

export const policyService = {
  async getActive() {
    const response = await client.get("/politicas/vigente");
    return response.data.data;
  },
  async list() {
    const response = await client.get("/politicas");
    return response.data.data;
  },
  async create(payload) {
    const response = await client.post("/politicas", payload);
    return response.data.data;
  }
};
