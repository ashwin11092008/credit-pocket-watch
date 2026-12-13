import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { INPUT_TYPES, STATUSES } from "./domain";
import { createReport, fetchReports, fetchResources, setReportStatus } from "./reports.server";

export const listReports = createServerFn({ method: "GET" }).handler(async () => fetchReports());

export const listResources = createServerFn({ method: "GET" }).handler(async () => fetchResources());

const submitSchema = z
  .object({
    description: z.string().trim().max(4000),
    location: z.string().trim().max(200),
    inputType: z.enum(INPUT_TYPES),
    language: z.enum(["en", "hi"]),
    imageDataUrl: z
      .string()
      .max(2_000_000)
      .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
      .optional(),
  })
  .refine((d) => d.description.length >= 5 || d.imageDataUrl !== undefined, {
    message: "Describe the emergency or attach a photo",
  });

export const submitEmergency = createServerFn({ method: "POST" })
  .inputValidator((d) => submitSchema.parse(d))
  .handler(async ({ data }) => createReport(data));

const statusSchema = z.object({ id: z.string().uuid(), status: z.enum(STATUSES) });

export const updateReportStatus = createServerFn({ method: "POST" })
  .inputValidator((d) => statusSchema.parse(d))
  .handler(async ({ data }) => setReportStatus(data.id, data.status));
