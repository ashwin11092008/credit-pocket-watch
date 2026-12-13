import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { useI18n } from "./i18n";
import { updateReportStatus } from "./reports.functions";

export function useStatusUpdate() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const update = useServerFn(updateReportStatus);
  return useMutation({
    mutationFn: update,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast.success(t("statusUpdated"));
    },
    onError: () => toast.error(t("updateFailed")),
  });
}
