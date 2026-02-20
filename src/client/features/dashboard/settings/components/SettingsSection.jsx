import React from "react";

export default function SettingsSection({ title, description, right, children }) {
  return (
    <section className="bg-card/60 border border-border/60 rounded-2xl overflow-hidden">
      <div className="p-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-base font-semibold text-foreground">{title}</div>
          {description ? (
            <div className="text-sm text-foreground/60 mt-1">{description}</div>
          ) : null}
        </div>

        {right ? <div className="shrink-0">{right}</div> : null}
      </div>

      {children ? (
        <div className="px-4 pb-4">
          <div className="border-t border-border/60 pt-4">{children}</div>
        </div>
      ) : null}
    </section>
  );
}
