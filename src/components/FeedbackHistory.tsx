import type { Task } from "../domain/models";
import { person } from "../data/seed";
import { StatusLabel } from "./ui";

export function FeedbackHistory({ task }: { task: Task }) {
  return (
    <section className="feedback" aria-label="Feedback history">
      <div className="section-heading">
        <h3>Feedback history</h3>
        <span className="muted">
          {task.feedback.length}{" "}
          {task.feedback.length === 1 ? "review" : "reviews"}
        </span>
      </div>
      {task.feedback.length ? (
        <ol className="feedback-timeline">
          {task.feedback
            .map((entry, index) => ({ entry, index }))
            .sort(
              (a, b) =>
                a.entry.date.localeCompare(b.entry.date) || a.index - b.index,
            )
            .map(({ entry, index }) => {
              const reviewer = person(entry.author);
              // Legacy feedback did not record a decision. Preserve it without inventing one.
              const attempt =
                entry.submissionAttempt ??
                task.submissions.reduce(
                  (last, s, i) => (s.date <= entry.date ? i + 1 : last),
                  0,
                );
              return (
                <li key={index} className="feedback-entry">
                  <span className="avatar small">{reviewer.initials}</span>
                  <article>
                    <div className="feedback-entry-heading">
                      <strong>{reviewer.name}</strong>
                      <span className="reviewer-role">
                        {reviewer.role === "doctor"
                          ? "Doctor"
                          : reviewer.role === "ta"
                            ? "TA"
                            : "Student"}
                      </span>
                      {entry.decision ? (
                        <StatusLabel status={entry.decision} />
                      ) : (
                        <span className="muted">Decision not recorded</span>
                      )}
                    </div>
                    <div className="feedback-entry-meta">
                      <time dateTime={entry.date}>{dateTime(entry.date)}</time>
                      <span>·</span>
                      <span>
                        {attempt
                          ? `Submission attempt ${attempt}`
                          : "Submission attempt not recorded"}
                      </span>
                    </div>
                    <p>{entry.text}</p>
                  </article>
                </li>
              );
            })}
        </ol>
      ) : (
        <p className="muted">
          No feedback yet. Your reviewer’s comments will appear here.
        </p>
      )}
    </section>
  );
}

export const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
