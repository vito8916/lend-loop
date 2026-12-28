import { cronJobs } from "convex/server"

import { internal } from "./_generated/api"

const crons = cronJobs()

crons.daily(
  "delete unused photos",
  { hourUTC: 3, minuteUTC: 0 },
  internal.tools.deleteUnusedImages
)

export default crons
