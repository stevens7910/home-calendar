export type MemberId = 'mama' | 'tata' | 'vojta' | 'adelka';

export interface FamilyMember {
  id: MemberId;
  name: string;
  role: string;
  initial: string;
  /** Pastel card background */
  bgColor: string;
  /** Soft pastel border */
  borderColor: string;
  /** Deeper accent color for text, dots, active pills */
  accentColor: string;
  /** Optional Google Calendar ID for future API sync */
  googleCalendarId?: string;
}

export type CalendarSourceType = 'mock' | 'google';

/**
 * Raw event as received from an external calendar source (e.g., Google Calendar API v3)
 * before cross-calendar deduplication/merging.
 */
export interface RawCalendarEvent {
  id: string;
  /** Standard iCalendar UID (Google Calendar provides iCalUID for shared/invited events) */
  iCalUID?: string;
  title: string;
  description?: string;
  location?: string;
  /** ISO-8601 date-time string (or YYYY-MM-DD for all-day events) */
  start: string;
  /** ISO-8601 date-time string (or YYYY-MM-DD for all-day events) */
  end: string;
  allDay?: boolean;
  memberId: MemberId;
  sourceCalendarId: string;
  sourceType: CalendarSourceType;
  category?: 'family' | 'work' | 'school' | 'sport' | 'health' | 'other';
}

export interface MergeMetadata {
  isMerged: boolean;
  mergedCount: number;
  rawEventIds: string[];
  sourceCalendarIds: string[];
  matchedBy?: 'iCalUID' | 'title_and_time';
}

/**
 * Unified calendar event consumed by the UI after deduplication.
 * Can belong to one or multiple family members.
 */
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  allDay: boolean;
  /** One or more members participating in this event (merged from duplicate events) */
  memberIds: MemberId[];
  category: 'family' | 'work' | 'school' | 'sport' | 'health' | 'other';
  mergeMeta: MergeMetadata;
}

export interface CreateCalendarEventInput {
  title: string;
  description?: string;
  location?: string;
  start: string;
  end: string;
  allDay: boolean;
  memberIds: MemberId[];
  category?: CalendarEvent['category'];
}

export type TaskFrequency = 'daily' | 'weekly' | 'once';

export interface TaskItem {
  id: string;
  title: string;
  memberId: MemberId;
  completed: boolean;
  points: number;
  frequency: TaskFrequency;
  timeOfDay?: 'morning' | 'afternoon' | 'evening';
  dueLabel?: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealPlanEntry {
  id: string;
  /** Day index 0 (Monday) .. 6 (Sunday) for the displayed week, or ISO YYYY-MM-DD */
  dateKey: string;
  mealType: MealType;
  title: string;
  notes?: string;
  ingredients?: string[];
  assignedMemberId?: MemberId;
}

export type ShoppingCategory =
  | 'produce'
  | 'bakery'
  | 'dairy'
  | 'meat'
  | 'pantry'
  | 'household';

export interface ShoppingItem {
  id: string;
  name: string;
  quantity?: string;
  category: ShoppingCategory;
  checked: boolean;
  addedBy?: MemberId;
}

export interface WeatherData {
  location: string;
  temperatureC: number;
  condition: string;
  conditionCode: 'sunny' | 'partly-cloudy' | 'cloudy' | 'rain' | 'snow';
  highC: number;
  lowC: number;
  humidity: number;
}

export type AppTab = 'calendar' | 'tasks' | 'meals' | 'shopping' | 'bakalari';
export type CalendarViewMode = 'week' | 'day';

/* ==================== BAKALÁŘI (ŠKOLNÍ PŘEHLED) ==================== */

export interface BakalariLesson {
  id: string;
  hourIndex: number;
  timeRange: string;
  subject: string;
  subjectShort: string;
  room: string;
  teacher: string;
  changeType: 'normal' | 'substitution' | 'cancelled' | 'room-change';
  changeNote?: string;
}

export interface BakalariMark {
  id: string;
  memberId: MemberId;
  subject: string;
  markText: string;
  caption: string;
  weight: number;
  dateLabel: string;
  isNew?: boolean;
}

export interface BakalariHomework {
  id: string;
  memberId: MemberId;
  subject: string;
  content: string;
  dueLabel: string;
  completed: boolean;
}

export interface BakalariNotice {
  id: string;
  memberId: MemberId;
  from: string;
  title: string;
  preview: string;
  dateLabel: string;
  unread: boolean;
}

export interface BakalariChildSummary {
  memberId: MemberId;
  schoolName: string;
  className: string;
  averageGrade: string;
  todayLessons: BakalariLesson[];
  recentMarks: BakalariMark[];
  homeworks: BakalariHomework[];
  notices: BakalariNotice[];
}
