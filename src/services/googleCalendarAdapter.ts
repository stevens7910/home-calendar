import type {
  CalendarEvent,
  CreateCalendarEventInput,
  MemberId,
  RawCalendarEvent,
} from '../types/domain';
import { mergeDuplicateEvents } from './deduplication';
import type { CalendarRepository, DateRange } from './repositories';

/**
 * Subset of Google Calendar API v3 Event resource fields used by the adapter.
 * @see https://developers.google.com/calendar/api/v3/reference/events
 */
export interface GoogleCalendarApiEvent {
  id: string;
  iCalUID?: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  start?: {
    date?: string; // YYYY-MM-DD (all-day)
    dateTime?: string; // RFC3339 timestamp
  };
  end?: {
    date?: string;
    dateTime?: string;
  };
}

export interface GoogleCalendarSourceConfig {
  calendarId: string;
  memberId: MemberId;
}

export interface GoogleCalendarAdapterOptions {
  /** Returns a valid OAuth 2.0 Bearer access token (with calendar.readonly scope) */
  getAccessToken: () => Promise<string>;
  /** Mapping of Google Calendar IDs to family members */
  sources: GoogleCalendarSourceConfig[];
  /** Optional tolerance in minutes for heuristic title+time deduplication */
  dedupToleranceMinutes?: number;
}

function subtractOneDay(yyyyMmDd: string): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d - 1));
  return dt.toISOString().slice(0, 10);
}

/**
 * Infers participating family member(s) from the event title so a shared or primary
 * calendar still color-codes events for Máma, Táta, Vojta, and Adélka.
 */
function inferMembersFromTitle(
  summary: string,
  fallbackMember: MemberId
): MemberId[] {
  const found: MemberId[] = [];
  if (/vojt/i.test(summary)) found.push('vojta');
  if (/ad[eé]l/i.test(summary)) found.push('adelka');
  if (/(^|\s)m[aá]m/i.test(summary)) found.push('mama');
  if (/(^|\s)t[aá]t/i.test(summary)) found.push('tata');
  if (found.length === 0) found.push(fallbackMember);
  return Array.from(new Set(found));
}

/**
 * Maps a single Google Calendar API v3 event to one or more `RawCalendarEvent` entries.
 */
export function mapGoogleEventToRawList(
  gEvent: GoogleCalendarApiEvent,
  source: GoogleCalendarSourceConfig
): RawCalendarEvent[] {
  if (gEvent.status === 'cancelled') return [];

  const isAllDay = Boolean(gEvent.start?.date && !gEvent.start?.dateTime);
  const start = gEvent.start?.dateTime ?? gEvent.start?.date;
  let end = gEvent.end?.dateTime ?? gEvent.end?.date ?? start;

  if (!start || !end) return [];

  // Google Calendar all-day end.date is exclusive — convert to inclusive YYYY-MM-DD
  if (isAllDay && end > start) {
    end = subtractOneDay(end);
  }

  const title = gEvent.summary?.trim() || '(Bez názvu)';
  const members = inferMembersFromTitle(title, source.memberId);

  return members.map((memberId) => ({
    id: `gcal:${source.calendarId}:${gEvent.id}:${memberId}`,
    iCalUID: gEvent.iCalUID,
    title,
    description: gEvent.description,
    location: gEvent.location,
    start,
    end,
    allDay: isAllDay,
    memberId,
    sourceCalendarId: source.calendarId,
    sourceType: 'google',
    category: 'family',
  }));
}

/**
 * Live Google Calendar API v3 repository.
 * Fetches events across all configured family calendars in parallel,
 * normalizes them to `RawCalendarEvent`, and merges duplicates via `mergeDuplicateEvents`.
 */
export class GoogleCalendarRepository implements CalendarRepository {
  readonly providerName = 'Google Calendar API v3';
  private readonly options: GoogleCalendarAdapterOptions;

  constructor(options: GoogleCalendarAdapterOptions) {
    this.options = options;
  }

  async listEvents(range: DateRange): Promise<CalendarEvent[]> {
    if (this.options.sources.length === 0) return [];

    const token = await this.options.getAccessToken();
    const timeMin = encodeURIComponent(range.start.toISOString());
    const timeMax = encodeURIComponent(range.end.toISOString());

    const results = await Promise.all(
      this.options.sources.map(async (source) => {
        const calId = encodeURIComponent(source.calendarId);
        const url = `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${timeMin}&timeMax=${timeMax}`;

        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          throw new Error(
            `Google Calendar API chyba (${response.status}) pro kalendář ${source.calendarId}`
          );
        }

        const data = (await response.json()) as {
          items?: GoogleCalendarApiEvent[];
        };

        return (data.items ?? []).flatMap((item) =>
          mapGoogleEventToRawList(item, source)
        );
      })
    );

    const flatRawEvents = results.flat();
    return mergeDuplicateEvents(flatRawEvents, {
      timeToleranceMinutes: this.options.dedupToleranceMinutes ?? 10,
    });
  }

  async createEvent(_input: CreateCalendarEventInput): Promise<CalendarEvent> {
    throw new Error(
      'V režimu jen pro čtení (Google Calendar) přidávejte události přímo v Google Kalendáři.'
    );
  }

  async deleteEvent(_eventId: string): Promise<void> {
    throw new Error(
      'V režimu jen pro čtení (Google Calendar) mažte události přímo v Google Kalendáři.'
    );
  }
}
