import { formatMonthYear } from '../constants/palette';

export function TicketGallery({
  groups,
  isLoading,
  onSelectTicket,
}) {
  if (isLoading) {
    return (
      <section className="gallery-state" aria-label="Loading ticket album">
        <p className="gallery-state-text">(loading tickets from atlas...)</p>
      </section>
    );
  }

  if (groups.length === 0) {
    return (
      <section className="gallery-state" aria-label="Empty ticket album">
        <h2 className="month-heading">No tickets yet</h2>
        <p className="gallery-state-text">
          (drop your first movie ticket above)
        </p>
      </section>
    );
  }

  return (
    <div className="gallery-chapters">
      {groups.length > 1 && (
        <nav className="month-jump-nav" aria-label="Jump to month">
          <span className="jump-label">(chapters:</span>
          <ul className="jump-list">
            {groups.map((group) => (
              <li key={group.key}>
                <a className="jump-link" href={`#month-${group.key}`}>
                  {group.label}
                </a>
              </li>
            ))}
          </ul>
          <span className="jump-label">)</span>
        </nav>
      )}

      {groups.map((group, groupIndex) => (
        <section
          key={group.key}
          id={`month-${group.key}`}
          className="month-section"
          aria-labelledby={`heading-${group.key}`}
        >
          <div className="month-header-row">
            <h2 id={`heading-${group.key}`} className="month-heading">
              {formatMonthYear(group.month, group.year)}
            </h2>
            <span className="month-count">({group.tickets.length})</span>
          </div>

          <ul className="tickets-flow">
            {group.tickets.map((ticket, ticketIndex) => {
              const isAboveFold = groupIndex === 0 && ticketIndex < 4;

              return (
                <li key={ticket._id} className="ticket-item">
                  <div className="ticket-frame">
                    <button
                      type="button"
                      className="ticket-trigger"
                      onClick={() => onSelectTicket(ticket)}
                      aria-label={`View ticket ${ticket.originalName} from ${group.label}`}
                    >
                      <img
                        src={ticket.imageUrl}
                        alt={ticket.originalName}
                        className="ticket-png"
                        loading={isAboveFold ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
