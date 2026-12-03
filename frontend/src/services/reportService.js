import client from "../api/client";

export const reportService = {
  async getSummary(filters = {}) {
    const response = await client.get("/reportes", { params: filters });
    return response.data.data;
  }
};
