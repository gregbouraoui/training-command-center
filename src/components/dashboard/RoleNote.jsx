import { useAuth } from "@/lib/AuthContext";

const ROLES = {
  admin: "Signed in as admin: full access to every record, role and sync.",
  coach: "Signed in as coach: you can read and edit all training data.",
  athlete: "Signed in as athlete: you can read the shared plan and your own records.",
};

export default function RoleNote() {
  const { user, isLoadingAuth } = useAuth();
  if (isLoadingAuth || !user) return null;

  const access = user.access_role ?? user.data?.access_role;
  const key = user.role === "admin" ? "admin" : access === "coach" ? "coach" : "athlete";

  return (
    <p className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-2.5 text-[12px] text-muted-foreground shadow-sm">
      <span className="rounded-full bg-primary/12 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-primary">
        {key}
      </span>
      <span>{ROLES[key]}</span>
    </p>
  );
}