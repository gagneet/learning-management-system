// Status filters for the student homework tracker (?status=). Plain module: the server page and the client both read it.
export const HOMEWORK_FILTERS = ["ALL", "NOT_STARTED", "IN_PROGRESS", "SUBMITTED", "GRADED"] as const;
export type StatusFilter = (typeof HOMEWORK_FILTERS)[number];
