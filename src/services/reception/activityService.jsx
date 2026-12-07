import { httpGet, buildQuery } from "./http";

export const activityService = {
  getActivity: (params = {}) =>
    httpGet(`/reception/activity${buildQuery(params)}`),
};
