export type DomainErrorCode =
  | "not_found"
  | "outside_window"
  | "slot_blocked"
  | "slot_taken"
  | "session_cancelled"
  | "participant_required"
  | "confirmation_required";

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
