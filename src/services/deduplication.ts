import type { CalendarEvent, MemberId, RawCalendarEvent } from '../types/domain';

export interface DeduplicationOptions {
  /**
   * Maximum difference in minutes between two events' start/end times
   * to still consider them duplicates when titles match.
   */
  timeToleranceMinutes?: number;
}

const DEFAULT_TOLERANCE_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Normalizes event titles for resilient duplicate matching across calendars:
 * lowercases, strips Czech/Unicode diacritics, collapses whitespace and punctuation.
 */
export function normalizeEventTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getTimestamp(iso: string): number {
  return new Date(iso).getTime();
}

function areTimesEquivalent(
  a: RawCalendarEvent,
  b: RawCalendarEvent,
  toleranceMs: number
): boolean {
  const aAllDay = Boolean(a.allDay);
  const bAllDay = Boolean(b.allDay);
  if (aAllDay !== bAllDay) return false;

  if (aAllDay && bAllDay) {
    return a.start.slice(0, 10) === b.start.slice(0, 10);
  }

  const startDiff = Math.abs(getTimestamp(a.start) - getTimestamp(b.start));
  const endDiff = Math.abs(getTimestamp(a.end) - getTimestamp(b.end));
  return startDiff <= toleranceMs && endDiff <= toleranceMs;
}

function pickRicherText(a?: string, b?: string): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return b.length > a.length ? b : a;
}

function uniqueOrdered<T>(items: T[]): T[] {
  return Array.from(new Set(items));
}

/**
 * Pure cross-calendar deduplication & merging engine.
 *
 * Designed for Google Calendar API integration where the same family event
 * often exists in multiple calendars (e.g. shared invite with matching `iCalUID`,
 * or manually created in both Petra's and Lukáš's calendars with the same title & time).
 */
export function mergeDuplicateEvents(
  rawEvents: RawCalendarEvent[],
  options: DeduplicationOptions = {}
): CalendarEvent[] {
  const toleranceMs =
    (options.timeToleranceMinutes ?? DEFAULT_TOLERANCE_MS / 60000) * 60 * 1000;

  interface Cluster {
    primary: RawCalendarEvent;
    events: RawCalendarEvent[];
    matchedBy?: 'iCalUID' | 'title_and_time';
  }

  const clusters: Cluster[] = [];

  for (const raw of rawEvents) {
    let matchedCluster: Cluster | undefined;
    let matchReason: 'iCalUID' | 'title_and_time' | undefined;

    for (const cluster of clusters) {
      const ref = cluster.primary;

      // 1. Strong match: identical iCalUID (standard Google Calendar shared invite identifier)
      if (raw.iCalUID && ref.iCalUID && raw.iCalUID === ref.iCalUID) {
        matchedCluster = cluster;
        matchReason = 'iCalUID';
        break;
      }

      // 2. Heuristic match: normalized title + equivalent start/end time
      if (
        normalizeEventTitle(raw.title) === normalizeEventTitle(ref.title) &&
        areTimesEquivalent(raw, ref, toleranceMs)
      ) {
        matchedCluster = cluster;
        matchReason = 'title_and_time';
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.events.push(raw);
      if (!matchedCluster.matchedBy) {
        matchedCluster.matchedBy = matchReason;
      }
    } else {
      clusters.push({
        primary: raw,
        events: [raw],
      });
    }
  }

  return clusters
    .map((cluster): CalendarEvent => {
      const { primary, events, matchedBy } = cluster;
      const memberIds = uniqueOrdered<MemberId>(events.map((e) => e.memberId));
      const rawEventIds = events.map((e) => e.id);
      const sourceCalendarIds = uniqueOrdered(
        events.map((e) => e.sourceCalendarId)
      );

      let description = primary.description;
      let location = primary.location;
      for (const ev of events.slice(1)) {
        description = pickRicherText(description, ev.description);
        location = pickRicherText(location, ev.location);
      }

      return {
        id: events.length > 1 ? `merged:${rawEventIds.join('+')}` : primary.id,
        title: primary.title,
        description,
        location,
        start: primary.start,
        end: primary.end,
        allDay: Boolean(primary.allDay),
        memberIds,
        category: primary.category ?? 'family',
        mergeMeta: {
          isMerged: events.length > 1,
          mergedCount: events.length,
          rawEventIds,
          sourceCalendarIds,
          matchedBy: events.length > 1 ? matchedBy : undefined,
        },
      };
    })
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      return getTimestamp(a.start) - getTimestamp(b.start);
    });
}
