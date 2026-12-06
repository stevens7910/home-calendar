import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GitMerge,
  LogIn,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CalendarEvent,
  CalendarViewMode,
  CreateCalendarEventInput,
  FamilyMember,
  MemberId,
} from '../types/domain';
import {
  addDays,
  formatFullDateCzech,
  formatLongWeekdayCzech,
  formatShortWeekdayCzech,
  formatTime,
  formatWeekRangeCzech,
  getWeekDays,
  isSameDay,
  toDateKey,
} from '../utils/dateUtils';

interface CalendarViewProps {
  events: CalendarEvent[];
  members: FamilyMember[];
  activeMemberIds: MemberId[];
  anchorDate: Date;
  viewMode: CalendarViewMode;
  isGoogleConnected: boolean;
  googleEmail?: string;
  onOpenGoogleConnect: () => void;
  onChangeAnchorDate: (date: Date) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onCreateEvent: (input: CreateCalendarEventInput) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
}

const DAY_HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 - 21:00

function getEventDateKeys(ev: CalendarEvent): string[] {
  if (!ev.allDay) {
    return [toDateKey(new Date(ev.start))];
  }
  const startKey = ev.start.slice(0, 10);
  const endKey = ev.end.slice(0, 10);
  if (endKey <= startKey) return [startKey];

  const keys: string[] = [];
  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  const cur = new Date(sy, sm - 1, sd);
  const last = new Date(ey, em - 1, ed);
  let guard = 0;
  while (cur <= last && guard < 31) {
    keys.push(toDateKey(cur));
    cur.setDate(cur.getDate() + 1);
    guard++;
  }
  return keys;
}

export function CalendarView({
  events,
  members,
  activeMemberIds,
  anchorDate,
  viewMode,
  isGoogleConnected,
  googleEmail,
  onOpenGoogleConnect,
  onChangeAnchorDate,
  onChangeViewMode,
  onCreateEvent,
  onDeleteEvent,
}: CalendarViewProps) {
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Add event form state
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => toDateKey(anchorDate));
  const [newStartTime, setNewStartTime] = useState('16:00');
  const [newEndTime, setNewEndTime] = useState('17:00');
  const [newAllDay, setNewAllDay] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newMemberIds, setNewMemberIds] = useState<MemberId[]>(['mama']);

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const visibleEvents = useMemo(() => {
    const activeSet = new Set(activeMemberIds);
    return events.filter((ev) => ev.memberIds.some((id) => activeSet.has(id)));
  }, [events, activeMemberIds]);

  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const today = useMemo(() => new Date(), []);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of visibleEvents) {
      for (const key of getEventDateKeys(ev)) {
        const list = map.get(key) ?? [];
        list.push(ev);
        map.set(key, list);
      }
    }
    return map;
  }, [visibleEvents]);

  const handlePrev = () => {
    onChangeAnchorDate(addDays(anchorDate, viewMode === 'week' ? -7 : -1));
  };

  const handleNext = () => {
    onChangeAnchorDate(addDays(anchorDate, viewMode === 'week' ? 7 : 1));
  };

  const handleToday = () => {
    onChangeAnchorDate(new Date());
  };

  const openAddModalForDate = (date: Date) => {
    setNewDate(toDateKey(date));
    setNewTitle('');
    setNewLocation('');
    setNewDescription('');
    setNewAllDay(false);
    setNewMemberIds(
      activeMemberIds.length > 0 ? [activeMemberIds[0]] : ['mama']
    );
    setIsAddModalOpen(true);
  };

  const toggleNewEventMember = (id: MemberId) => {
    setNewMemberIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((m) => m !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleSubmitNewEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const start = newAllDay
      ? newDate
      : new Date(`${newDate}T${newStartTime}:00`).toISOString();
    const end = newAllDay
      ? newDate
      : new Date(`${newDate}T${newEndTime}:00`).toISOString();

    await onCreateEvent({
      title: newTitle.trim(),
      location: newLocation.trim() || undefined,
      description: newDescription.trim() || undefined,
      start,
      end,
      allDay: newAllDay,
      memberIds: newMemberIds,
    });
    setIsAddModalOpen(false);
  };

  const renderEventCard = (ev: CalendarEvent) => {
    const primaryMember = memberMap.get(ev.memberIds[0]) ?? members[0];
    const isMultiMember = ev.memberIds.length > 1;

    // For multi-member merged events, give a warm neutral tinted card with multi-avatar dots
    const cardBg = isMultiMember ? '#FFF8EE' : primaryMember?.bgColor ?? '#F3EDE4';
    const cardBorder = isMultiMember
      ? '#E8D5B7'
      : primaryMember?.borderColor ?? '#E2D9CE';
    const leftAccent = isMultiMember
      ? '#D97746'
      : primaryMember?.accentColor ?? '#685F55';

    return (
      <button
        key={ev.id}
        type="button"
        className="event-card"
        onClick={() => setSelectedEvent(ev)}
        style={{
          backgroundColor: cardBg,
          borderColor: cardBorder,
          borderLeftColor: leftAccent,
        }}
      >
        <div className="event-card-top">
          <span className="event-time" style={{ color: leftAccent }}>
            {ev.allDay
              ? 'Celý den'
              : `${formatTime(ev.start)} – ${formatTime(ev.end)}`}
          </span>
          {ev.mergeMeta.isMerged && (
            <span
              className="merged-pill"
              title={`Sloučeno ze ${ev.mergeMeta.mergedCount} kalendářů`}
            >
              <GitMerge size={11} />
              {ev.mergeMeta.mergedCount}
            </span>
          )}
        </div>

        <div className="event-title">{ev.title}</div>

        {ev.location && (
          <div className="event-location">
            <MapPin size={11} />
            <span>{ev.location}</span>
          </div>
        )}

        <div className="event-members-row">
          <div className="event-member-dots">
            {ev.memberIds.map((mId) => {
              const m = memberMap.get(mId);
              if (!m) return null;
              return (
                <span
                  key={mId}
                  className="event-mini-avatar"
                  style={{ backgroundColor: m.accentColor }}
                  title={m.name}
                >
                  {m.initial}
                </span>
              );
            })}
          </div>
        </div>
      </button>
    );
  };

  // Daily view data
  const anchorKey = toDateKey(anchorDate);
  const dayEvents = eventsByDay.get(anchorKey) ?? [];
  const dayAllDayEvents = dayEvents.filter((ev) => ev.allDay);
  const dayTimedEvents = dayEvents.filter((ev) => !ev.allDay);

  return (
    <section aria-label="Kalendář">
      <div className="view-toolbar">
        <div className="view-toolbar-left">
          <button
            type="button"
            className="btn-icon"
            onClick={handlePrev}
            aria-label="Předchozí období"
          >
            <ChevronLeft size={20} />
          </button>
          <button type="button" className="btn-secondary" onClick={handleToday}>
            Dnes
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={handleNext}
            aria-label="Další období"
          >
            <ChevronRight size={20} />
          </button>
          <h2 className="view-title">
            {viewMode === 'week'
              ? formatWeekRangeCzech(weekDays)
              : formatFullDateCzech(anchorDate)}
          </h2>
        </div>

        <div className="view-toolbar-right">
          <div className="segmented-control" role="tablist" aria-label="Pohled kalendáře">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'week'}
              className={`segmented-btn ${viewMode === 'week' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('week')}
            >
              Týden
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'day'}
              className={`segmented-btn ${viewMode === 'day' ? 'active' : ''}`}
              onClick={() => onChangeViewMode('day')}
            >
              Den
            </button>
          </div>

          <button
            type="button"
            className="btn-secondary"
            onClick={onOpenGoogleConnect}
            title={
              isGoogleConnected
                ? `Připojeno: ${googleEmail}`
                : 'Přihlásit se k vlastnímu Google Kalendáři'
            }
          >
            <LogIn size={16} />
            <span>{isGoogleConnected ? 'Google připojen' : 'Připojit Google'}</span>
          </button>

          {!isGoogleConnected && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => openAddModalForDate(anchorDate)}
            >
              <Plus size={18} />
              <span>Nová událost</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === 'week' ? (
        <div className="calendar-week-grid">
          {weekDays.map((day) => {
            const key = toDateKey(day);
            const isToday = isSameDay(day, today);
            const items = eventsByDay.get(key) ?? [];

            return (
              <div
                key={key}
                className={`day-column ${isToday ? 'is-today' : ''}`}
              >
                <div
                  className="day-column-header"
                  onClick={() => {
                    onChangeAnchorDate(day);
                    onChangeViewMode('day');
                  }}
                  title="Otevřít denní pohled"
                >
                  <span className="day-weekday">
                    {formatShortWeekdayCzech(day)}
                  </span>
                  <span className="day-number">{day.getDate()}</span>
                </div>

                <div className="day-column-body">
                  {items.length > 0 ? (
                    items.map(renderEventCard)
                  ) : (
                    <div className="day-empty-hint">Volný den</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="calendar-day-layout">
          <div className="day-timeline-card">
            {dayAllDayEvents.length > 0 && (
              <div className="day-allday-strip">
                {dayAllDayEvents.map(renderEventCard)}
              </div>
            )}

            <div className="day-hours-list">
              {DAY_HOURS.map((hour) => {
                const hourEvents = dayTimedEvents.filter((ev) => {
                  const h = new Date(ev.start).getHours();
                  return h === hour;
                });

                return (
                  <div key={hour} className="day-hour-row">
                    <div className="day-hour-label">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                    <div className="day-hour-events">
                      {hourEvents.map(renderEventCard)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className="day-summary-card">
            <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem' }}>
              {formatLongWeekdayCzech(anchorDate)}
            </h3>
            <p
              style={{
                margin: '0 0 16px 0',
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
              }}
            >
              {dayEvents.length === 0
                ? 'Dnes nejsou naplánovány žádné události.'
                : `Celkem ${dayEvents.length} ${
                    dayEvents.length === 1
                      ? 'událost'
                      : dayEvents.length < 5
                        ? 'události'
                        : 'událostí'
                  } pro vybrané členy.`}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {dayEvents.map(renderEventCard)}
            </div>
          </aside>
        </div>
      )}

      {/* Event Detail Modal (including Deduplication / Merge Inspector) */}
      {selectedEvent && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedEvent(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{selectedEvent.title}</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setSelectedEvent(null)}
                aria-label="Zavřít"
              >
                <X size={18} />
              </button>
            </div>

            <div className="form-stack">
              <div style={{ fontSize: '0.92rem', fontWeight: 600 }}>
                {selectedEvent.allDay
                  ? 'Celodenní událost'
                  : `${formatFullDateCzech(new Date(selectedEvent.start))} · ${formatTime(
                      selectedEvent.start
                    )} – ${formatTime(selectedEvent.end)}`}
              </div>

              {selectedEvent.location && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.88rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <MapPin size={16} />
                  <span>{selectedEvent.location}</span>
                </div>
              )}

              {selectedEvent.description && (
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                    color: 'var(--text-secondary)',
                    background: 'var(--bg-canvas)',
                    padding: 12,
                    borderRadius: 14,
                  }}
                >
                  {selectedEvent.description}
                </p>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                {selectedEvent.memberIds.map((mId) => {
                  const m = memberMap.get(mId);
                  if (!m) return null;
                  return (
                    <span
                      key={mId}
                      className="member-filter-chip"
                      style={{
                        backgroundColor: m.bgColor,
                        borderColor: m.borderColor,
                        color: m.accentColor,
                      }}
                    >
                      <span
                        className="member-avatar-dot"
                        style={{ backgroundColor: m.accentColor }}
                      >
                        {m.initial}
                      </span>
                      {m.name}
                    </span>
                  );
                })}
              </div>

              {selectedEvent.mergeMeta.isMerged && (
                <div
                  style={{
                    marginTop: 6,
                    padding: 12,
                    borderRadius: 14,
                    background: '#FFF8EE',
                    border: '1px solid #F0D9B5',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontWeight: 700,
                      color: '#B7791F',
                      marginBottom: 4,
                    }}
                  >
                    <GitMerge size={15} />
                    <span>
                      Sloučeno ze {selectedEvent.mergeMeta.mergedCount} kalendářů (
                      {selectedEvent.mergeMeta.matchedBy === 'iCalUID'
                        ? 'shodné iCalUID'
                        : 'shodný název a čas'}
                      )
                    </span>
                  </div>
                  <div>
                    Zdroje: {selectedEvent.mergeMeta.sourceCalendarIds.join(', ')}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                style={{ color: '#C53030' }}
                onClick={async () => {
                  await onDeleteEvent(selectedEvent.id);
                  setSelectedEvent(null);
                }}
              >
                <Trash2 size={16} />
                <span>Smazat</span>
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setSelectedEvent(null)}
              >
                Hotovo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Event Modal */}
      {isAddModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsAddModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Nová událost</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Zavřít"
              >
                <X size={18} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleSubmitNewEvent}>
              <label className="form-label">
                Název události
                <input
                  className="input-field"
                  type="text"
                  required
                  placeholder="Např. Rodinný výlet na kolo"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </label>

              <div className="form-row-2">
                <label className="form-label">
                  Datum
                  <input
                    className="input-field"
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                  />
                </label>

                <label
                  className="form-label"
                  style={{ justifyContent: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 8 }}
                >
                  <input
                    type="checkbox"
                    checked={newAllDay}
                    onChange={(e) => setNewAllDay(e.target.checked)}
                  />
                  <span>Celý den</span>
                </label>
              </div>

              {!newAllDay && (
                <div className="form-row-2">
                  <label className="form-label">
                    Začátek
                    <input
                      className="input-field"
                      type="time"
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                    />
                  </label>
                  <label className="form-label">
                    Konec
                    <input
                      className="input-field"
                      type="time"
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                    />
                  </label>
                </div>
              )}

              <label className="form-label">
                Místo (volitelné)
                <input
                  className="input-field"
                  type="text"
                  placeholder="Např. Stromovka"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                />
              </label>

              <div className="form-label">
                <span>Pro koho (více členů = sloučená událost)</span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  {members.map((m) => {
                    const selected = newMemberIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        className={`member-filter-chip ${selected ? 'active' : 'inactive'}`}
                        onClick={() => toggleNewEventMember(m.id)}
                        style={{
                          backgroundColor: m.bgColor,
                          borderColor: m.borderColor,
                          color: m.accentColor,
                        }}
                      >
                        <span
                          className="member-avatar-dot"
                          style={{ backgroundColor: m.accentColor }}
                        >
                          {m.initial}
                        </span>
                        {m.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="form-label">
                Poznámka
                <textarea
                  className="input-field"
                  rows={2}
                  placeholder="Volitelné detaily..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsAddModalOpen(false)}
                >
                  Zrušit
                </button>
                <button type="submit" className="btn-primary">
                  Uložit událost
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
