import Modal from "../ui/modal";
import { useToast } from "../../context/use-toast";
import { useApiAction } from "../../hooks/use-api-action";
import { cancelEvent, type EventSummary } from "../../services/event.service";

interface CancelEventDialogProps {
  event: EventSummary;
  onClose: () => void;
  /** Asks the page to reload events after the cancellation was tried. */
  onRefresh: () => void;
}

export default function CancelEventDialog({
  event,
  onClose,
  onRefresh,
}: CancelEventDialogProps) {
  const { notify } = useToast();
  const { run } = useApiAction(cancelEvent, "Unable to cancel this event.");

  async function confirm() {
    const outcome = await run(event.id);

    if (outcome.ok) {
      notify("Event cancelled.");
      onClose();
      onRefresh();
    }
  }

  return (
    <Modal title="Cancel this event?" onClose={onClose}>
      <p className="mt-2 font-medium break-words">{event.name}</p>

      {/* The API does not report how many bookings an event has, so this
          states what cancelling does without a count. */}
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-foreground-secondary">
        <li>No new bookings will be accepted.</li>
        <li>The event cannot be edited or given more seats.</li>
        <li>
          Existing bookings are not changed. Ticket holders will see
          &ldquo;Event cancelled by organizer&rdquo; on My Bookings.
        </li>
      </ul>

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="rounded-lg border border-border px-5 py-3 text-sm font-semibold hover:bg-surface-hover"
        >
          Keep event
        </button>
        <button
          type="button"
          onClick={confirm}
          className="rounded-lg bg-danger px-5 py-3 text-sm font-semibold text-accent-foreground hover:opacity-90"
        >
          Yes, cancel event
        </button>
      </div>
    </Modal>
  );
}
