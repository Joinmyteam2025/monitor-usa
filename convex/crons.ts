import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "deliver due sequences",
  { minutes: 15 },
  internal.sequenceRunner.processDue,
  {},
);

crons.interval(
  "send education emails",
  { hours: 24 },
  internal.educationRunner.sendDue,
  {},
);

export default crons;
