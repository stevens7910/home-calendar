import type { MemberId } from '../types/domain';

const STORAGE_CLIENT_ID = 'home_calendar_google_client_id';
const STORAGE_CALENDAR_MAP = 'home_calendar_google_calendar_map';

export interface GoogleCalendarListItem {
  id: string;
  summary: string;
  primary?: boolean;
  backgroundColor?: string;
}

export interface CalendarMemberMapping {
  enabled: boolean;
  memberId: MemberId;
}

export type CalendarMappingsRecord = Record<string, CalendarMemberMapping>;

export interface GoogleSession {
  accessToken: string;
  expiresAt: number;
  email: string;
  calendars: GoogleCalendarListItem[];
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GisTokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => GisTokenClient;
          revoke: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

const SCOPES =
  'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/userinfo.email';

export function getSavedGoogleClientId(): string {
  const fromStorage = localStorage.getItem(STORAGE_CLIENT_ID)?.trim();
  if (fromStorage) return fromStorage;
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() ?? '';
}

export function saveGoogleClientId(clientId: string): void {
  const trimmed = clientId.trim();
  if (trimmed) {
    localStorage.setItem(STORAGE_CLIENT_ID, trimmed);
  } else {
    localStorage.removeItem(STORAGE_CLIENT_ID);
  }
}

export function getSavedCalendarMappings(): CalendarMappingsRecord {
  try {
    const raw = localStorage.getItem(STORAGE_CALENDAR_MAP);
    if (!raw) return {};
    return JSON.parse(raw) as CalendarMappingsRecord;
  } catch {
    return {};
  }
}

export function saveCalendarMappings(mappings: CalendarMappingsRecord): void {
  localStorage.setItem(STORAGE_CALENDAR_MAP, JSON.stringify(mappings));
}

export function buildDefaultMappings(
  calendars: GoogleCalendarListItem[],
  existing: CalendarMappingsRecord
): CalendarMappingsRecord {
  const next: CalendarMappingsRecord = { ...existing };
  for (const cal of calendars) {
    if (!next[cal.id]) {
      const lower = cal.summary.toLowerCase();
      let defaultMember: MemberId = 'tata';
      if (lower.includes('rodina') || lower.includes('family')) {
        defaultMember = 'mama';
      } else if (lower.includes('vojt')) {
        defaultMember = 'vojta';
      } else if (lower.includes('adél') || lower.includes('adel')) {
        defaultMember = 'adelka';
      }
      // Enable primary and family calendars by default; skip holidays/birthdays by default
      const isSystemCal =
        cal.id.includes('#holiday@group') || cal.id.includes('#contacts@group');
      next[cal.id] = {
        enabled: !isSystemCal,
        memberId: defaultMember,
      };
    }
  }
  return next;
}

async function fetchUserEmail(accessToken: string): Promise<string> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return 'Google účet';
  const data = (await res.json()) as { email?: string };
  return data.email ?? 'Google účet';
}

async function fetchUserCalendars(
  accessToken: string
): Promise<GoogleCalendarListItem[]> {
  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/users/me/calendarList',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Nepodařilo se načíst seznam kalendářů (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { items?: GoogleCalendarListItem[] };
  return data.items ?? [];
}

/**
 * Triggers Google Identity Services OAuth2 popup flow purely client-side.
 * No secrets or personal data are stored in the repository.
 */
export async function signInWithGoogle(clientId: string): Promise<GoogleSession> {
  const trimmedId = clientId.trim();
  if (!trimmedId) {
    throw new Error('Zadejte nejprve Google OAuth Client ID.');
  }

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error(
      'Google Identity Services skript se ještě nenačetl. Zkontrolujte připojení k internetu a zkuste to znovu.'
    );
  }

  const tokenResp = await new Promise<GisTokenResponse>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: trimmedId,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(
              resp.error_description || resp.error || 'Přihlášení bylo zrušeno.'
            )
          );
          return;
        }
        resolve(resp);
      },
      error_callback: (err) => {
        reject(new Error(err.message || 'Chyba při otevírání Google přihlášení.'));
      },
    });

    client.requestAccessToken({ prompt: 'consent' });
  });

  const accessToken = tokenResp.access_token!;
  const expiresInSec = tokenResp.expires_in ?? 3500;
  const expiresAt = Date.now() + expiresInSec * 1000;

  const [email, calendars] = await Promise.all([
    fetchUserEmail(accessToken),
    fetchUserCalendars(accessToken),
  ]);

  saveGoogleClientId(trimmedId);
  return { accessToken, expiresAt, email, calendars };
}

export function signOutGoogle(accessToken?: string): void {
  if (accessToken && window.google?.accounts?.oauth2) {
    try {
      window.google.accounts.oauth2.revoke(accessToken);
    } catch {
      // Ignore revoke network errors
    }
  }
}
