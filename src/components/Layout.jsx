import { Link, useLocation } from "@tanstack/react-router";
import Brand from "@/components/Brand";
import RaceMini from "@/components/RaceMini";
import UserMenu from "@/components/UserMenu";
import { NAV_ITEMS, isActivePath } from "@/lib/nav";
import { cn } from "@/lib/utils";

function NavLinks({ compact = false, pathname }) {
  return (
    <nav className={cn(compact ? "no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" : "mt-8 space-y-1")}>
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
        const active = isActivePath(pathname, to);
        return (
          <Link
            key={to}
            to={to}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors",
              compact && "shrink-0 border border-border/70 py-1.5 text-xs",
              active
                ? "bg-primary/12 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Icon className={cn("h-4 w-4 shrink-0", compact && "hidden")} strokeWidth={1.75} aria-hidden="true" />
            <span className="whitespace-nowrap">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default function Layout({ children }) {
  const pathname = useLocation({ select: (location) => location.pathname });

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/70 bg-card/30 px-4 py-6 lg:flex">
        <div className="px-2">
          <Brand />
        </div>
        <NavLinks pathname={pathname} />
        <div className="mt-auto space-y-3">
          <RaceMini />
          <UserMenu />
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 px-4 pb-2 pt-3 backdrop-blur-xl lg:hidden">
        <div className="mb-3 flex items-center justify-between gap-3">
          <Brand compact />
          <div className="w-44">
            <UserMenu />
          </div>
        </div>
        <NavLinks compact pathname={pathname} />
      </header>

      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-20 pt-5 sm:px-7 sm:pt-8 lg:pt-10">{children}</main>
      </div>
    </div>
  );
}