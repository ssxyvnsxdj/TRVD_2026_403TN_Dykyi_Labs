import { httpClient } from "./httpClient";

export const taskService = {
  async list(groupId) {
    const { data } = await httpClient.get(`/groups/${groupId}/tasks`);
    return data;
  },
  async create(groupId, payload) {
    const { data } = await httpClient.post(`/groups/${groupId}/tasks`, payload);
    return data;
  },
  async update(groupId, taskId, payload) {
    const { data } = await httpClient.put(`/groups/${groupId}/tasks/${taskId}`, payload);
    return data;
  },
  async remove(groupId, taskId) {
    await httpClient.delete(`/groups/${groupId}/tasks/${taskId}`);
  }
};
