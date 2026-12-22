// Personal job-search targets sync from the same monday board; they stay out of the training UI.
const JOB_SEARCH = /(job|application|apply|networking|network|outreach|career|interview|recruiter)/i;

/** Only training, race, health and recovery goals belong on screen. */
export function isTrainingGoal(goal) {
  const text = [goal?.title, goal?.category, goal?.description].filter(Boolean).join(" ");
  return !JOB_SEARCH.test(text);
}

export function trainingGoals(goals) {
  return (goals || []).filter(isTrainingGoal);
}

export const GOAL_STATUS_LABELS = {
  on_track: "On track",
  at_risk: "At risk",
  achieved: "Achieved",
  missed: "Missed",
};

export const GOAL_STATUS_BADGE = {
  on_track: "bg-chart-2/15 text-chart-2",
  at_risk: "bg-chart-4/15 text-chart-4",
  achieved: "bg-primary/12 text-primary",
  missed: "bg-destructive/15 text-destructive",
};

export const GOAL_STATUS_BAR = {
  on_track: "bg-chart-2",
  at_risk: "bg-chart-4",
  achieved: "bg-primary",
  missed: "bg-destructive",
};

/** Categories come straight from the monday board, so colour them by meaning. */
export function categoryTone(category) {
  const value = String(category ?? "").toLowerCase();
  if (/race|performance|time|pace/.test(value)) return "bg-chart-3/15 text-chart-3";
  if (/habit|consist|routine/.test(value)) return "bg-chart-5/15 text-chart-5";
  if (/health|fuel|sleep|recover/.test(value)) return "bg-chart-2/15 text-chart-2";
  if (/job|search|logistic|plan/.test(value)) return "bg-chart-4/15 text-chart-4";
  return "bg-secondary text-muted-foreground";
}