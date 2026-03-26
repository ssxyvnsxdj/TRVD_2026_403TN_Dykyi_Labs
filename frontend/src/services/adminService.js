import { httpClient } from "./httpClient";

export const adminService = {
  async listUsers() {
    const { data } = await httpClient.get("/admin/users");
    return data;
  }
};
