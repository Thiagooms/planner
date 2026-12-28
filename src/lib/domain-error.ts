export type DomainErrorCode =
  | "not_found"
  | "outside_window"
  | "slot_blocked"
  | "slot_taken"
  | "session_cancelled"
  | "session_recorded"
  | "session_in_future"
  | "invalid_attendance"
  | "participant_required"
  | "confirmation_required"
  | "plan_full"
  | "nothing_to_push"
  | "semester_overlap"
  | "outside_semester"
  | "code_taken"
  | "assessment_graded"
  | "absence_in_future"
  | "absence_exists"
  | "already_restored"
  | "invalid_time"
  | "study_overlap";

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "DomainError";
  }
}
