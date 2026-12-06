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
  /** Returns a valid OAuth 2.0 Bearer access token (with calendar.readonly / calendar.events scope) */
  getAccessToken: () => Promise<string>;
  /** Mapping of Google Calendar IDs to family members */
  sources: GoogleCalendarSourceConfig[];
  /** Optional tolerance in minutes for heuristic title+time deduplication */
  dedupToleranceMinutes?: number;
}

/**
 * Maps a single Google Calendar API v3 event to our internal `RawCalendarEvent`.
 */
export function mapGoogleEventToRaw(
  gEvent: GoogleCalendarApiEvent,
  source: GoogleCalendarSourceConfig
): RawCalendarEvent | null {
  if (gEvent.status === 'cancelled') return null;

  const isAllDay = Boolean(gEvent.start?.date && !gEvent.start?.dateTime);
  const start = gEvent.start?.dateTime ?? gEvent.start?.date;
  const end = gEvent.end?.dateTime ?? gEvent.end?.date ?? start;

  if (!start || !end) return null;

  return {
    id: `gcal:${source.calendarId}:${gEvent.id}`,
    iCalUID: gEvent.iCalUID,
    title: gEvent.summary?.trim() || '(Bez názvu)',
    description: gEvent.description,
    location: gEvent.location,
    start,
    end,
    allDay: isAllDay,
    memberId: source.memberId,
    sourceCalendarId: source.calendarId,
    sourceType: 'google',
    category: 'family',
  };
}

/**
 * Ready-to-connect Google Calendar API v3 repository.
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
    const token = await this.options.getAccessToken();
    const timeMin = encodeURIComponent(range.start.toISOString());
    const timeMax = encodeURIComponent(range.end.toISOString());

    const results = await Promise.all(
      this.options.sources.map(async (source) => {
        const calId = encodeURIComponent(source.calendarId);
        const url = `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?singleEvents=true&orderBy=startTime&timeMin=${timeMin}&timeMax=${timeMax}`;

        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!response.ok) {
          throw new Error(
            `Google Calendar API error (${response.status}) for ${source.calendarId}`
          );
        }

        const data = (await response.json()) as {
          items?: GoogleCalendarApiEvent[];
        };

        return (data.items ?? [])
          .map((item) => mapGoogleEventToRaw(item, source))
          .filter((ev): ev is RawCalendarEvent => ev !== null);
      })
    );

    const flatRawEvents = results.flat();
    return mergeDuplicateEvents(flatRawEvents, {
      timeToleranceMinutes: this.options.dedupToleranceMinutes ?? 10,
    });
  }

  async createEvent(_input: CreateCalendarEventInput): Promise<CalendarEvent> {
    throw new Error(
      'GoogleCalendarRepository.createEvent bude aktivní po připojení OAuth2 přihlášení.'
    );
  }

  async deleteEvent(_eventId: string): Promise<void> {
    throw new Error(
      'GoogleCalendarRepository.deleteEvent bude aktivní po připojení OAuth2 přihlášení.'
    );
  }
}
