import { apiUrl } from './client';

function normalizeTicket(ticket) {
  return {
    ...ticket,
    imageUrl: apiUrl(ticket.imageUrl),
  };
}

export async function fetchTickets() {
  const res = await fetch(apiUrl('/api/tickets'), {
    credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to load tickets');
  }
  return (data.tickets || []).map(normalizeTicket);
}

export async function uploadTickets(files, { month, year }) {
  const formData = new FormData();
  formData.append('month', String(month));
  formData.append('year', String(year));

  for (const file of files) {
    formData.append('tickets', file);
  }

  const res = await fetch(apiUrl('/api/tickets'), {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to upload tickets');
  }
  return (data.tickets || []).map(normalizeTicket);
}

export async function deleteTicket(id) {
  const res = await fetch(apiUrl(`/api/tickets/${id}`), {
    method: 'DELETE',
    credentials: 'include',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to delete ticket');
  }
  return data.deletedId;
}
