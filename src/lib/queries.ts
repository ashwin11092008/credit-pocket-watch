import { queryOptions } from "@tanstack/react-query";

import { listReports, listResources } from "./reports.functions";

export const reportsQuery = queryOptions({
  queryKey: ["reports"],
  queryFn: () => listReports(),
  staleTime: 15_000,
});

export const resourcesQuery = queryOptions({
  queryKey: ["resources"],
  queryFn: () => listResources(),
  staleTime: 5 * 60_000,
});
