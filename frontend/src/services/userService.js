import client from "../api/client";

export const userService = {
  async list() {
    const response = await client.get("/usuarios");
    return response.data.data;
  },
  async create(payload) {
    const response = await client.post("/usuarios", payload);
    return response.data.data;
  }
};
