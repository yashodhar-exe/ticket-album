import { useEffect, useRef, useState } from 'react';
import { MONTH_NAMES, formatMonthYear } from '../constants/palette';
import { StubOutlineIcon } from './Doodles';

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 16 }, (_, i) => CURRENT_YEAR - 10 + i);

function EditorialPicker({ label, value, options, onChange, disabled }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const activeOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className="editorial-picker">
      <button
        type="button"
        className="editorial-select"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {activeOption.label}
      </button>

      {isOpen && (
        <ul
          role="listbox"
          aria-label={label}
          className="editorial-dropdown-list"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`editorial-dropdown-item${isSelected ? ' is-selected' : ''}`}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                >
                  {opt.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const MONTH_OPTIONS = MONTH_NAMES.map((name, idx) => ({
  value: idx + 1,
  label: name,
}));

const YEAR_PICKER_OPTIONS = YEAR_OPTIONS.map((yr) => ({
  value: yr,
  label: String(yr),
}));

export function EditorialUpload({
  selectedMonth,
  selectedYear,
  onMonthChange,
  onYearChange,
  onFilesSelected,
  isUploading,
  statusMessage,
  errorMessage,
  latestTicket,
  onInspectLatest,
  isSlotDragOver,
  onSlotDragOver,
  onSlotDragLeave,
  onSlotDrop,
}) {
  const fileInputRef = useRef(null);

  const handleTriggerClick = () => {
    if (!isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleInputChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onFilesSelected(files);
    }
    e.target.value = '';
  };

  const targetLabel = formatMonthYear(selectedMonth, selectedYear);

  return (
    <section className="editorial-hero" aria-label="Upload movie tickets">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,.png,image/webp,image/jpeg"
        multiple
        className="sr-only"
        onChange={handleInputChange}
        aria-label="Choose ticket PNG files to upload"
      />

      <h1 className="editorial-lines">
        <span className="editorial-line">
          <span className="editorial-word">tic</span>
          <button
            type="button"
            className={`inline-slot inline-upload-slot${isSlotDragOver ? ' is-drag-over' : ''}${isUploading ? ' is-uploading' : ''}`}
            onClick={handleTriggerClick}
            onDragOver={onSlotDragOver}
            onDragLeave={onSlotDragLeave}
            onDrop={onSlotDrop}
            disabled={isUploading}
            aria-label={`Upload ticket PNGs for ${targetLabel}`}
          >
            <span className="upload-slot-plus" aria-hidden="true">
              {isUploading ? '↑' : '+'}
            </span>
            <span className="upload-slot-text">
              {isUploading ? 'saving...' : 'drop png'}
            </span>
          </button>
          <span className="editorial-word">kets</span>
        </span>

        <span className="editorial-line">
          <span className="editorial-word">for</span>
          {latestTicket ? (
            <button
              type="button"
              className="inline-slot inline-preview-slot"
              onClick={() => onInspectLatest(latestTicket)}
              aria-label={`Inspect latest uploaded ticket: ${latestTicket.originalName}`}
            >
              <img
                src={latestTicket.imageUrl}
                alt={latestTicket.originalName}
                className="inline-preview-img"
                fetchpriority="high"
              />
            </button>
          ) : (
            <button
              type="button"
              className="inline-slot inline-preview-slot is-empty"
              onClick={handleTriggerClick}
              aria-label="Add your first ticket PNG"
            >
              <StubOutlineIcon className="inline-preview-icon" />
            </button>
          )}
          <span className="editorial-word">movies</span>
        </span>

        <span className="editorial-line">
          <span className="editorial-word">I</span>
          <span className="editorial-word">watched</span>
          <span className="inline-slot inline-date-slot">
            <EditorialPicker
              label="Ticket month"
              value={selectedMonth}
              options={MONTH_OPTIONS}
              onChange={onMonthChange}
              disabled={isUploading}
            />
            <EditorialPicker
              label="Ticket year"
              value={selectedYear}
              options={YEAR_PICKER_OPTIONS}
              onChange={onYearChange}
              disabled={isUploading}
            />
          </span>
          <span className="editorial-word">lately</span>
        </span>
      </h1>

      <div className="editorial-substatus" role="status" aria-live="polite">
        {errorMessage ? (
          <span className="status-error">({errorMessage})</span>
        ) : statusMessage ? (
          <span>({statusMessage})</span>
        ) : (
          <span>
            (click + drop png · drag anywhere · paste ctrl+v)
          </span>
        )}
      </div>
    </section>
  );
}
