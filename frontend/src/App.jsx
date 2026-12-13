import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchCurrentUser, logoutUser } from './api/authApi';
import { deleteTicket, fetchTickets, uploadTickets } from './api/ticketsApi';
import { AuthPage } from './components/AuthPage';
import { EditorialUpload } from './components/EditorialUpload';
import { SocialFooter } from './components/SocialFooter';
import { TicketGallery } from './components/TicketGallery';
import { TicketLightbox } from './components/TicketLightbox';
import {
  formatMonthYear,
  pickInitialColor,
  pickNextColor,
} from './constants/palette';
import './App.css';

const ALLOWED_EXTENSIONS = /\.(png|webp|jpe?g)$/i;

function getModeFromHash() {
  return window.location.hash === '#/register' ? 'register' : 'login';
}

function filterImageFiles(fileList) {
  return Array.from(fileList || []).filter(
    (file) =>
      file.type === 'image/png' ||
      file.type === 'image/webp' ||
      file.type === 'image/jpeg' ||
      ALLOWED_EXTENSIONS.test(file.name)
  );
}

function groupTicketsInUploadOrder(tickets) {
  const map = new Map();

  for (const ticket of tickets) {
    const key = `${ticket.year}-${String(ticket.month).padStart(2, '0')}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        month: ticket.month,
        year: ticket.year,
        label: formatMonthYear(ticket.month, ticket.year),
        tickets: [],
      });
    }
    map.get(key).tickets.push(ticket);
  }

  return Array.from(map.values());
}

function App() {
  const [bgColor, setBgColor] = useState(() => pickInitialColor());
  const [user, setUser] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [authMode, setAuthMode] = useState(() => getModeFromHash());

  const [tickets, setTickets] = useState([]);
  const [loadedUserId, setLoadedUserId] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTicket, setActiveTicket] = useState(null);
  const [isGlobalDragOver, setIsGlobalDragOver] = useState(false);
  const [isSlotDragOver, setIsSlotDragOver] = useState(false);
  const dragDepthRef = useRef(0);

  // Sync background color CSS variable on root so body & dialog backdrop match
  useEffect(() => {
    document.documentElement.style.setProperty('--poster-bg', bgColor.hex);
  }, [bgColor]);

  // Sync login/register mode with browser hash navigation
  useEffect(() => {
    const handleHashChange = () => setAuthMode(getModeFromHash());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleModeChange = useCallback((nextMode) => {
    setAuthMode(nextMode);
    const targetHash = nextMode === 'register' ? '#/register' : '#/login';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  // Check existing session cookie on startup
  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (active) {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) {
          setIsAuthChecking(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Load user's tickets from MongoDB Atlas once authenticated
  useEffect(() => {
    if (!user) return undefined;

    let active = true;
    fetchTickets()
      .then((list) => {
        if (active) {
          setTickets(list);
          setErrorMessage('');
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(err.message || 'could not load tickets');
        }
      })
      .finally(() => {
        if (active) {
          setLoadedUserId(user.id);
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  const isLoading = Boolean(user) && loadedUserId !== user.id;

  const handleAuthenticated = useCallback((authenticatedUser) => {
    setUser(authenticatedUser);
    setStatusMessage('');
    setErrorMessage('');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Clear local session state even if network call fails
    }
    setUser(null);
    setTickets([]);
    setLoadedUserId(null);
    setActiveTicket(null);
    setStatusMessage('');
    setErrorMessage('');
    setAuthMode('login');
    window.location.hash = '#/login';
  }, []);

  const handleUploadFiles = useCallback(
    async (rawFiles) => {
      if (!user) return;
      const validFiles = filterImageFiles(rawFiles);
      if (validFiles.length === 0) {
        setErrorMessage('only png (or webp/jpg) ticket files are supported');
        return;
      }

      const targetLabel = formatMonthYear(selectedMonth, selectedYear);
      setIsUploading(true);
      setErrorMessage('');
      setStatusMessage(
        `uploading ${validFiles.length} ${validFiles.length === 1 ? 'ticket' : 'tickets'} to ${targetLabel}...`
      );

      try {
        const created = await uploadTickets(validFiles, {
          month: selectedMonth,
          year: selectedYear,
        });
        setTickets((prev) => [...prev, ...created]);
        setStatusMessage(
          `added ${created.length} ${created.length === 1 ? 'ticket' : 'tickets'} to ${targetLabel}`
        );
      } catch (err) {
        setErrorMessage(err.message || 'upload failed');
        setStatusMessage('');
      } finally {
        setIsUploading(false);
      }
    },
    [selectedMonth, selectedYear, user]
  );

  // Global drag-and-drop across the whole page (only when logged in)
  useEffect(() => {
    if (!user) return undefined;

    const hasFiles = (e) =>
      Array.from(e.dataTransfer?.types || []).includes('Files');

    const handleDragEnter = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsGlobalDragOver(true);
    };

    const handleDragOver = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    };

    const handleDragLeave = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsGlobalDragOver(false);
        setIsSlotDragOver(false);
      }
    };

    const handleDrop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsGlobalDragOver(false);
      setIsSlotDragOver(false);
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length > 0 && !isUploading) {
        handleUploadFiles(files);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [handleUploadFiles, isUploading, user]);

  // Clipboard paste (Ctrl+V) support for ticket PNGs (only when logged in)
  useEffect(() => {
    if (!user) return undefined;

    const handlePaste = (e) => {
      if (isUploading) return;
      const items = Array.from(e.clipboardData?.items || []);
      const files = items
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter(Boolean);

      if (files.length > 0) {
        e.preventDefault();
        handleUploadFiles(files);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleUploadFiles, isUploading, user]);

  const handleDeleteTicket = useCallback(
    async (id) => {
      setDeletingId(id);
      setErrorMessage('');
      try {
        await deleteTicket(id);
        setTickets((prev) => prev.filter((t) => t._id !== id));
        if (activeTicket?._id === id) {
          setActiveTicket(null);
        }
        setStatusMessage('ticket removed from album');
      } catch (err) {
        setErrorMessage(err.message || 'could not remove ticket');
      } finally {
        setDeletingId(null);
      }
    },
    [activeTicket]
  );

  const groups = useMemo(() => groupTicketsInUploadOrder(tickets), [tickets]);
  const latestTicket = tickets.length > 0 ? tickets[tickets.length - 1] : null;
  const targetLabel = formatMonthYear(selectedMonth, selectedYear);

  return (
    <div className="album-shell">
      <header className="top-meta-bar">
        <div className="meta-left">
          <span className="meta-pill">(ticket album)</span>
        </div>

        {user && <span className="meta-user">{user.name}</span>}

        <div className="meta-right">
          {user && (
            <button
              type="button"
              className="meta-action-btn meta-muted"
              onClick={handleLogout}
            >
              logout
            </button>
          )}
          <button
            type="button"
            className="meta-action-btn"
            onClick={() => setBgColor((prev) => pickNextColor(prev.hex))}
            aria-label={`Change background color from ${bgColor.name} ${bgColor.hex}`}
          >
            bg: {bgColor.hex}
          </button>
        </div>
      </header>

      <main className="album-main">
        {isAuthChecking ? null : !user ? (
          <AuthPage
            mode={authMode}
            onModeChange={handleModeChange}
            onAuthenticated={handleAuthenticated}
          />
        ) : (
          <>
            <EditorialUpload
              selectedMonth={selectedMonth}
              selectedYear={selectedYear}
              onMonthChange={setSelectedMonth}
              onYearChange={setSelectedYear}
              onFilesSelected={handleUploadFiles}
              isUploading={isUploading}
              statusMessage={statusMessage}
              errorMessage={errorMessage}
              latestTicket={latestTicket}
              onInspectLatest={setActiveTicket}
              isSlotDragOver={isSlotDragOver}
              onSlotDragOver={(e) => {
                e.preventDefault();
                setIsSlotDragOver(true);
              }}
              onSlotDragLeave={() => setIsSlotDragOver(false)}
              onSlotDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                dragDepthRef.current = 0;
                setIsGlobalDragOver(false);
                setIsSlotDragOver(false);
                const files = Array.from(e.dataTransfer?.files || []);
                if (files.length > 0 && !isUploading) {
                  handleUploadFiles(files);
                }
              }}
            />

            <div className="poster-rule" aria-hidden="true" />

            <TicketGallery
              groups={groups}
              isLoading={isLoading}
              onSelectTicket={setActiveTicket}
            />
          </>
        )}
      </main>

      {!isAuthChecking && !user && <SocialFooter />}

      {user && isGlobalDragOver && (
        <div className="global-drop-overlay" aria-hidden="true">
          <div className="global-drop-frame">
            <span className="global-drop-tag">(drop anywhere)</span>
            <p className="global-drop-title">
              add ticket pngs → {targetLabel}
            </p>
          </div>
        </div>
      )}

      {user && (
        <TicketLightbox
          ticket={activeTicket}
          tickets={tickets}
          onClose={() => setActiveTicket(null)}
          onNavigate={setActiveTicket}
          onDelete={handleDeleteTicket}
          isDeleting={deletingId === activeTicket?._id}
        />
      )}
    </div>
  );
}

export default App;
