import { httpGet, httpPut } from "./http";

export const settingsService = {
  getSettings: () => httpGet("/reception/settings"),
  updateSettings: (data) => httpPut("/reception/settings", data),
};
