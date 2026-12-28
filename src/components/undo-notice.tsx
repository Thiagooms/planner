import { Icon } from "./icon";

type UndoNoticeProps = { message: string | null; isPending: boolean; onUndo: () => void };

export function UndoNotice({ message, isPending, onUndo }: UndoNoticeProps) {
  return (
    <div role="status">
      {message && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="panel-note wrap-anywhere">{message}</p>
          <button
            className="button button-quiet button-compact"
            type="button"
            aria-disabled={isPending}
            onClick={onUndo}
          >
            <Icon name="undo" />
            Desfazer
          </button>
        </div>
      )}
    </div>
  );
}
