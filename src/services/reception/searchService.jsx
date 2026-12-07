import { httpGet, buildQuery } from "./http";

export const searchService = {
  globalSearch: (q) =>
    httpGet(`/reception/search${buildQuery({ q })}`),
  searchGuests: (q) =>
    httpGet(`/reception/guests/search${buildQuery({ q })}`),
};

export const notificationService = {
  getNotifications: () => httpGet("/reception/notifications"),
};
