export const TYPE_LABELS = {
  long_run: "Long run",
  easy_run: "Easy",
  tempo: "Tempo",
  intervals: "Intervals",
  recovery: "Recovery",
  strength: "Strength",
  cross_train: "Cross train",
  rest: "Rest",
};

export const TYPE_BADGE = {
  long_run: "bg-primary/12 text-primary",
  easy_run: "bg-chart-5/15 text-chart-5",
  tempo: "bg-chart-4/15 text-chart-4",
  intervals: "bg-chart-3/15 text-chart-3",
  recovery: "bg-secondary text-muted-foreground",
  strength: "bg-chart-2/15 text-chart-2",
  cross_train: "bg-chart-2/15 text-chart-2",
  rest: "bg-secondary text-muted-foreground",
};

export const STATUS_LABELS = {
  planned: "Planned",
  completed: "Completed",
  missed: "Missed",
  skipped: "Skipped",
};

export const STATUS_BADGE = {
  planned: "bg-secondary text-muted-foreground",
  completed: "bg-primary/12 text-primary",
  missed: "bg-destructive/15 text-destructive",
  skipped: "bg-secondary text-muted-foreground",
};

export const FILTER_TABS = [
  { value: "all", label: "All" },
  { value: "long_run", label: "Long runs" },
  { value: "easy_run", label: "Easy" },
  { value: "tempo", label: "Tempo" },
  { value: "intervals", label: "Intervals" },
  { value: "recovery", label: "Recovery" },
  { value: "strength", label: "Strength" },
  { value: "cross_train", label: "Cross" },
  { value: "rest", label: "Rest" },
];

export const RUN_TYPES = ["long_run", "easy_run", "tempo", "intervals", "recovery"];

/** Weather only makes sense for a session you actually run. */
export function isRun(workout) {
  return RUN_TYPES.includes(workout?.type) && Number(workout?.planned_miles) > 0;
}

export const STATUS_OPTIONS = [
  { value: "all", label: "Any status" },
  { value: "planned", label: "Planned" },
  { value: "completed", label: "Completed" },
  { value: "missed", label: "Missed" },
  { value: "skipped", label: "Skipped" },
];