import { httpClient } from "./httpClient";

export const groupService = {
  async list() {
    const { data } = await httpClient.get("/groups");
    return data;
  },
  async create(payload) {
    const { data } = await httpClient.post("/groups", payload);
    return data;
  },
  async joinByCode(payload) {
    const { data } = await httpClient.post("/groups/join-by-code", payload);
    return data;
  },
  async joinByInvite(payload) {
    const { data } = await httpClient.post("/groups/join-by-invite", payload);
    return data;
  },
  async listMyInvites() {
    const { data } = await httpClient.get("/groups/my-invites");
    return data;
  },
  async respondToInvite(inviteId, decision) {
    const { data } = await httpClient.post(`/groups/invites/${inviteId}/respond`, { decision });
    return data;
  },
  async listMembers(groupId) {
    const { data } = await httpClient.get(`/groups/${groupId}/members`);
    return data;
  },
  async createEmailInvite(groupId, payload) {
    const { data } = await httpClient.post(`/groups/${groupId}/invites/email`, payload);
    return data;
  },
  async listInvites(groupId) {
    const { data } = await httpClient.get(`/groups/${groupId}/invites`);
    return data;
  }
};
