import { z } from "zod"

import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type Category,
  type Condition,
} from "@/features/tools/labels"
import type { PhotoChange } from "@/features/tools/photo-field"

/** Quick feedback in the form. The backend checks the same rules again. */
export const toolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name.")
    .max(80, "Use 80 characters or fewer."),
  category: z.enum(Object.keys(CATEGORY_LABELS) as Category[]),
  condition: z.enum(Object.keys(CONDITION_LABELS) as Condition[]),
  description: z
    .string()
    .trim()
    .min(1, "Enter a short description.")
    .max(500, "Use 500 characters or fewer."),
  photo: z.custom<PhotoChange>().optional(),
})

export type ToolValues = z.infer<typeof toolSchema>
