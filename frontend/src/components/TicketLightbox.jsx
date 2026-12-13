import { useEffect, useRef } from 'react';
import { formatMonthYear } from '../constants/palette';

export function TicketLightbox({
  ticket,
  tickets,
  onClose,
  onNavigate,
  onDelete,
  isDeleting,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (ticket && !dialog.open) {
      dialog.showModal();
    } else if (!ticket && dialog.open) {
      dialog.close();
    }
  }, [ticket]);

  useEffect(() => {
    if (!ticket) return;

    const handleKeyDown = (e) => {
      const idx = tickets.findIndex((t) => t._id === ticket._id);
      if (idx === -1) return;

      if (e.key === 'ArrowRight' && idx < tickets.length - 1) {
        onNavigate(tickets[idx + 1]);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        onNavigate(tickets[idx - 1]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ticket, tickets, onNavigate]);

  const currentIndex = ticket
    ? tickets.findIndex((t) => t._id === ticket._id)
    : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex !== -1 && currentIndex < tickets.length - 1;

  return (
    <dialog
      ref={dialogRef}
      className="ticket-dialog"
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      aria-labelledby="lightbox-title"
    >
      {ticket && (
        <div className="lightbox-shell">
          <div className="lightbox-topbar">
            <div className="lightbox-meta">
              <h2 id="lightbox-title" className="lightbox-heading">
                {formatMonthYear(ticket.month, ticket.year)}
              </h2>
              <span className="lightbox-filename">
                ({ticket.originalName} · #{currentIndex + 1} of {tickets.length})
              </span>
            </div>
            <div className="lightbox-actions">
              <button
                type="button"
                className="lightbox-text-btn"
                onClick={() => onDelete(ticket._id)}
                disabled={isDeleting}
              >
                {isDeleting ? '(removing...)' : '(remove)'}
              </button>
              <button
                type="button"
                className="lightbox-close-btn"
                onClick={onClose}
                aria-label="Close ticket preview"
              >
                (close)
              </button>
            </div>
          </div>

          <div className="lightbox-stage">
            <button
              type="button"
              className="lightbox-nav-btn lightbox-prev-btn"
              onClick={() => hasPrev && onNavigate(tickets[currentIndex - 1])}
              disabled={!hasPrev}
              aria-label="Previous ticket"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M19 12H5M11 6L5 12L11 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            <img
              src={ticket.imageUrl}
              alt={ticket.originalName}
              className="lightbox-image"
            />

            <button
              type="button"
              className="lightbox-nav-btn lightbox-next-btn"
              onClick={() => hasNext && onNavigate(tickets[currentIndex + 1])}
              disabled={!hasNext}
              aria-label="Next ticket"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M5 12H19M13 6L19 12L13 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
