"use client";

import { useState, type ComponentProps } from "react";
import { ProgramEditor } from "@/features/programs/ui/editor";
import {
  ProgramWorkoutEntry,
  type ProgramWorkoutEntryProps,
} from "@/features/workouts/ui/program-workout-entry";

/** Only coordinates presentation state; saved props and server actions retain authority. */
export function PersonalWorkoutWorkspace({
  editor,
  entry,
}: {
  editor: Omit<
    ComponentProps<typeof ProgramEditor>,
    "onDirtyChange" | "interactionLocked"
  >;
  entry: Omit<ProgramWorkoutEntryProps, "dirty" | "onPendingChange">;
}) {
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <>
      <div className="mt-6 rounded-xl border border-primary/30 bg-surface px-6">
        <ProgramWorkoutEntry
          key={`${entry.context}:${entry.program.id}:${entry.program.version}`}
          {...entry}
          dirty={dirty}
          onPendingChange={setPending}
        />
      </div>
      <ProgramEditor
        {...editor}
        onDirtyChange={setDirty}
        interactionLocked={pending}
      />
    </>
  );
}
