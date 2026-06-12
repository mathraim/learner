import React, { useState } from "react";
import { useCourses } from "@/state/courses";
import { useLessonUI } from "@/state/lessonUI";
import { useUI } from "@/state/ui";
import { RunConfirm } from "../RunConfirm";
import { SKILLS } from "@/lib/skills";
import { buildPrompt, buildCardExtractionPrompt, slug as slugify } from "@/lib/prompts";
import type { SkillContext } from "@/lib/skills";
import { launchSkill } from "@/hooks/useCursorAgent";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import type { ModelSelection } from "../../../electron/fs/schemas";

/**
 * Context-aware Actions panel.
 *
 * Instead of dumping every skill button regardless of context, this
 * surfaces *just* the actions that make sense given the current view +
 * lesson + orchestrator state. Everything else lives inside a single
 * "All actions" expander at the bottom — still reachable, but not loud.
 */

interface SkillEntry {
  skillId: string;
  labelOverride?: string;
  disabled?: () => string | null;
  /** Override the template prompt (for orchestrated intents like card extraction). */
  promptBuilder?: (ctx: SkillContext) => string;
  /** Run as a background one-shot even if the skill is normally a session. */
  forceBackground?: boolean;
}

/** The "extract recall cards" intent: same skill, but a non-session run that
 *  mines cards from the open lesson rather than starting a recall session. */
const EXTRACT_CARDS_ENTRY: SkillEntry = {
  skillId: "spaced-repetition-scheduler",
  labelOverride: "Extract recall cards",
  promptBuilder: (ctx) => buildCardExtractionPrompt(ctx).prompt,
  forceBackground: true,
};

function relevantFor(
  view: string,
  hasLesson: boolean
): { primary: SkillEntry[]; hint?: string } {
  switch (view) {
    case "overview":
      return {
        primary: [],
        hint: "Today's next step is in the main panel — Run it from there.",
      };
    case "curriculum":
      return {
        primary: [
          { skillId: "curriculum-architect" },
          { skillId: "source-curator", labelOverride: "Update sources" },
        ],
      };
    case "lessons":
      return hasLesson
        ? {
            primary: [
              { skillId: "socratic-examiner" },
              { skillId: "feynman-coach" },
              { skillId: "drill-master" },
              { skillId: "mental-model-curator", labelOverride: "Add to models" },
              EXTRACT_CARDS_ENTRY,
            ],
          }
        : {
            primary: [{ skillId: "ultimate-teacher", labelOverride: "Teach next lesson" }],
            hint: "Open a lesson to see lesson-specific actions.",
          };
    case "exercises":
      return { primary: [{ skillId: "drill-master" }] };
    case "projects":
      return {
        primary: [
          { skillId: "project-architect" },
          { skillId: "critique-and-review" },
        ],
      };
    case "diagnose":
      return {
        primary: [{ skillId: "knowledge-diagnostician" }],
        hint: "Generate a diagnostic, then answer and grade it here.",
      };
    case "verify":
      return {
        primary: [
          { skillId: "socratic-examiner" },
          { skillId: "feynman-coach" },
        ],
        hint: "Verify a lesson by oral exam or teach-back.",
      };
    case "mentor":
      return { primary: [{ skillId: "mentor-channeler" }] };
    case "sources":
      return {
        primary: [
          { skillId: "source-curator" },
          { skillId: "source-curator", labelOverride: "More for this rung" },
        ],
      };
    case "frontier":
      return { primary: [{ skillId: "frontier-scout" }] };
    case "models":
      return { primary: [{ skillId: "mental-model-curator" }] };
    case "progress":
      return {
        primary: [
          { skillId: "progress-tracker" },
          { skillId: "progress-tracker", labelOverride: "What's next?" },
        ],
      };
    case "review":
      return {
        primary: [{ skillId: "spaced-repetition-scheduler" }],
        hint: "Reviewing happens with keyboard 1/2/3/4 in the main panel.",
      };
    case "agents":
    case "history":
    case "settings":
      return { primary: [], hint: "No actions relevant in this view." };
    default:
      return { primary: [] };
  }
}

const ALL_GROUPS: { title: string; entries: SkillEntry[] }[] = [
  {
    title: "Plan & navigate",
    entries: [
      { skillId: "curriculum-architect" },
      { skillId: "progress-tracker", labelOverride: "What's next?" },
    ],
  },
  {
    title: "Sources & frontier",
    entries: [{ skillId: "source-curator" }, { skillId: "frontier-scout" }],
  },
  {
    title: "Diagnose & teach",
    entries: [
      { skillId: "knowledge-diagnostician" },
      { skillId: "ultimate-teacher" },
    ],
  },
  {
    title: "Verify",
    entries: [
      { skillId: "socratic-examiner" },
      { skillId: "feynman-coach" },
      { skillId: "mentor-channeler" },
    ],
  },
  {
    title: "Practice & build",
    entries: [
      { skillId: "drill-master" },
      { skillId: "project-architect" },
      { skillId: "critique-and-review" },
    ],
  },
  {
    title: "Models & retention",
    entries: [
      { skillId: "mental-model-curator" },
      { skillId: "spaced-repetition-scheduler" },
    ],
  },
];

export function ActionsPanel() {
  const { activeCourse, activeSlug, currentLessonId, lessons } = useCourses();
  const pending = useLessonUI((s) => s.pendingSelectionAction);
  const setPending = useLessonUI((s) => s.setPendingSelectionAction);
  const activeView = useUI((s) => s.activeView);
  const [allOpen, setAllOpen] = useState(false);

  if (!activeCourse || !activeSlug) return null;

  const lesson = lessons.find((l) => l.id === currentLessonId);
  const ctx = makeCtx({
    courseSlug: activeSlug,
    topic: activeCourse.topic,
    title: activeCourse.title,
    additionalContext: activeCourse.additionalContext,
    level: activeCourse.level,
    hoursPerWeek: activeCourse.hoursPerWeek,
    currentRung: activeCourse.currentRung,
    lessonId: lesson?.id,
    lessonTitle: lesson?.title,
  });

  const { primary, hint } = relevantFor(activeView, !!lesson);

  return (
    <div className="h-full overflow-auto p-3.5 space-y-4">
      {pending && (
        <div className="surface-card rounded-2xl border-accent/40 p-3">
          <div className="text-[10px] uppercase tracking-[0.18em] text-accent mb-1.5">
            Pending selection action
          </div>
          <RunConfirm
            skillId={pending.skillId}
            prompt={pending.prompt}
            outputTarget={SKILLS[pending.skillId]?.outputHint(ctx) ?? ""}
            defaultModel={pending.defaultModel as ModelSelection}
            label={SKILLS[pending.skillId]?.label ?? pending.skillId}
            onConfirm={async (model, prompt) => {
              setPending(null);
              const skill = SKILLS[pending.skillId];
              if (skill?.isSession) {
                useLessonUI.getState().startSession({
                  skillId: pending.skillId,
                  courseSlug: activeSlug,
                  lessonId: lesson?.id,
                  model,
                  openingPrompt: prompt,
                });
              } else {
                await launchSkill({
                  courseSlug: activeSlug,
                  skillId: pending.skillId,
                  prompt,
                  model,
                });
              }
            }}
          />
          <button
            onClick={() => setPending(null)}
            className="ml-2 mt-2 rounded-md px-1.5 py-1 text-[11px] text-text-muted hover:bg-danger/10 hover:text-danger"
          >
            Dismiss
          </button>
        </div>
      )}

      <Suggestions />

      <section>
        <div className="text-[10px] uppercase tracking-[0.18em] text-text-muted px-1 mb-2 flex items-center gap-1.5">
          <Sparkles size={10} /> For this view
        </div>
        {primary.length === 0 ? (
          <div className="surface-card rounded-xl p-3 text-[12px] leading-5 text-text-muted">
            {hint ?? "Nothing context-specific here."}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {primary.map((e, i) => renderEntry(e, i, ctx, activeSlug, lesson?.id))}
          </div>
        )}
      </section>

      <section className="border-t border-border-subtle pt-3">
        <button
          onClick={() => setAllOpen((v) => !v)}
          className="w-full text-left flex min-h-8 items-center gap-1.5 rounded-lg px-1 text-[11px] uppercase tracking-[0.18em] text-text-muted hover:bg-bg-subtle hover:text-text-secondary"
        >
          {allOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          All actions
        </button>
        {allOpen && (
          <div className="mt-2 space-y-3">
            {ALL_GROUPS.map((g) => (
              <div key={g.title}>
                <div className="text-[10px] uppercase tracking-[0.18em] text-text-muted px-1 mb-1.5">
                  {g.title}
                </div>
                <div className="flex flex-col gap-1.5">
                  {g.entries.map((e, i) => renderEntry(e, i, ctx, activeSlug, lesson?.id))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function renderEntry(
  e: SkillEntry,
  i: number,
  ctx: ReturnType<typeof makeCtx>,
  slug: string,
  lessonId: string | undefined
) {
  const skill = SKILLS[e.skillId];
  if (!skill) return null;
  const disabledReason = e.disabled?.() ?? null;
  const prompt = e.promptBuilder ? e.promptBuilder(ctx) : buildPrompt(e.skillId, ctx);
  const runAsSession = skill.isSession && !e.forceBackground;
  return (
    <RunConfirm
      key={`${e.skillId}-${i}-${e.labelOverride ?? ""}`}
      skillId={e.skillId}
      prompt={prompt}
      outputTarget={skill.outputHint(ctx)}
      defaultModel={skill.defaultModel}
      label={e.labelOverride ?? skill.label}
      disabled={!!disabledReason}
      disabledReason={disabledReason ?? undefined}
      onConfirm={async (model, finalPrompt) => {
        if (runAsSession) {
          useLessonUI.getState().startSession({
            skillId: e.skillId,
            courseSlug: slug,
            lessonId,
            model,
            openingPrompt: finalPrompt,
          });
        } else {
          await launchSkill({
            courseSlug: slug,
            skillId: e.skillId,
            prompt: finalPrompt,
            model,
          });
        }
      }}
    />
  );
}

function Suggestions() {
  const { activeCourse, activeSlug, lessons, currentLessonId } = useCourses();
  if (!activeCourse || !activeSlug) return null;
  const lesson = lessons.find((l) => l.id === currentLessonId);

  const suggestions: {
    skillId: string;
    label: string;
    reason: string;
    promptBuilder?: (ctx: SkillContext) => string;
    forceBackground?: boolean;
  }[] = [];
  if (lesson && lesson.hasContent && !lesson.verifiedAt) {
    suggestions.push({
      skillId: "socratic-examiner",
      label: "Quiz me on this lesson",
      reason: "You've taught this lesson but haven't verified it.",
    });
  }
  if (lesson && lesson.hasContent && lesson.verifiedAt) {
    suggestions.push({
      skillId: "spaced-repetition-scheduler",
      label: "Extract recall cards",
      reason: "Mint atomic recall cards from this verified lesson into your deck.",
      promptBuilder: (ctx) => buildCardExtractionPrompt(ctx).prompt,
      forceBackground: true,
    });
  }
  if (suggestions.length === 0) return null;

  const ctx = makeCtx({
    courseSlug: activeSlug,
    topic: activeCourse.topic,
    title: activeCourse.title,
    additionalContext: activeCourse.additionalContext,
    level: activeCourse.level,
    hoursPerWeek: activeCourse.hoursPerWeek,
    currentRung: activeCourse.currentRung,
    lessonId: lesson?.id,
    lessonTitle: lesson?.title,
  });

  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-text-muted px-1 mb-1.5">
        Suggested next
      </div>
      <div className="flex flex-col gap-2">
        {suggestions.map((s, i) => {
          const skill = SKILLS[s.skillId];
          if (!skill) return null;
          return (
            <div
              key={i}
              className="surface-card rounded-2xl p-3"
            >
              <div className="mb-2 text-[12px] leading-5 text-text-secondary">{s.reason}</div>
              <RunConfirm
                skillId={s.skillId}
                prompt={s.promptBuilder ? s.promptBuilder(ctx) : buildPrompt(s.skillId, ctx)}
                outputTarget={skill.outputHint(ctx)}
                defaultModel={skill.defaultModel}
                label={s.label}
                onConfirm={async (model, prompt) => {
                  if (skill.isSession && !s.forceBackground) {
                    useLessonUI.getState().startSession({
                      skillId: s.skillId,
                      courseSlug: activeSlug,
                      lessonId: lesson?.id,
                      model,
                      openingPrompt: prompt,
                    });
                  } else {
                    await launchSkill({
                      courseSlug: activeSlug,
                      skillId: s.skillId,
                      prompt,
                      model,
                    });
                  }
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function makeCtx(p: {
  courseSlug: string;
  topic: string;
  title: string;
  additionalContext?: string;
  level: string;
  hoursPerWeek: number;
  currentRung: string;
  lessonId?: string;
  lessonTitle?: string;
}) {
  const date = new Date().toISOString().slice(0, 10);
  return {
    courseSlug: p.courseSlug,
    topic: p.topic,
    title: p.title,
    additionalContext: p.additionalContext,
    level: p.level,
    hoursPerWeek: p.hoursPerWeek,
    currentRung: p.currentRung,
    date,
    lessonId: p.lessonId,
    lessonTitle: p.lessonTitle,
    rungSlug: slugify(p.currentRung),
    lessonSlug: p.lessonTitle ? slugify(p.lessonTitle) : undefined,
  };
}
