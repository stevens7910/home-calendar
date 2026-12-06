import type {
  BakalariChildSummary,
  CalendarEvent,
  CreateCalendarEventInput,
  FamilyMember,
  MealPlanEntry,
  RawCalendarEvent,
  ShoppingItem,
  TaskItem,
  WeatherData,
} from '../types/domain';
import { mergeDuplicateEvents } from './deduplication';
import {
  createInitialMealPlan,
  createInitialRawCalendarEvents,
  INITIAL_BAKALARI_SUMMARIES,
  INITIAL_SHOPPING_ITEMS,
  INITIAL_TASKS,
  MOCK_FAMILY_MEMBERS,
  MOCK_WEATHER,
} from './mockData';
import type {
  BakalariRepository,
  CalendarRepository,
  DateRange,
  FamilyRepository,
  MealRepository,
  ShoppingRepository,
  TaskRepository,
  WeatherService,
} from './repositories';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export class InMemoryFamilyRepository implements FamilyRepository {
  private readonly members: FamilyMember[] = [...MOCK_FAMILY_MEMBERS];

  async getMembers(): Promise<FamilyMember[]> {
    return [...this.members];
  }
}

/**
 * In-memory CalendarRepository that stores raw per-member events and always
 * passes them through `mergeDuplicateEvents()` — mirroring the exact pipeline
 * that `GoogleCalendarRepository` will use later.
 */
export class InMemoryCalendarRepository implements CalendarRepository {
  readonly providerName = 'Mock paměť (+ slučování duplicit)';
  private rawEvents: RawCalendarEvent[];

  constructor(anchorDate = new Date()) {
    this.rawEvents = createInitialRawCalendarEvents(anchorDate);
  }

  async listEvents(range: DateRange): Promise<CalendarEvent[]> {
    const startMs = range.start.getTime();
    const endMs = range.end.getTime();

    const filteredRaw = this.rawEvents.filter((ev) => {
      if (ev.allDay) {
        const dayStart = new Date(`${ev.start.slice(0, 10)}T00:00:00`).getTime();
        const dayEnd = new Date(`${ev.end.slice(0, 10)}T23:59:59`).getTime();
        return dayEnd >= startMs && dayStart <= endMs;
      }
      const evStart = new Date(ev.start).getTime();
      const evEnd = new Date(ev.end).getTime();
      return evEnd >= startMs && evStart <= endMs;
    });

    return mergeDuplicateEvents(filteredRaw);
  }

  async createEvent(input: CreateCalendarEventInput): Promise<CalendarEvent> {
    const sharedUid =
      input.memberIds.length > 1 ? `uid-local-${uid('shared')}` : undefined;

    const createdRaw: RawCalendarEvent[] = input.memberIds.map((memberId) => {
      const member = MOCK_FAMILY_MEMBERS.find((m) => m.id === memberId);
      return {
        id: uid('raw-ev'),
        iCalUID: sharedUid,
        title: input.title,
        description: input.description,
        location: input.location,
        start: input.start,
        end: input.end,
        allDay: input.allDay,
        memberId,
        sourceCalendarId: member?.googleCalendarId ?? `${memberId}@local`,
        sourceType: 'mock',
        category: input.category ?? 'family',
      };
    });

    this.rawEvents.push(...createdRaw);
    const merged = mergeDuplicateEvents(createdRaw);
    return merged[0];
  }

  async deleteEvent(eventId: string): Promise<void> {
    if (eventId.startsWith('merged:')) {
      const rawIds = new Set(eventId.replace('merged:', '').split('+'));
      this.rawEvents = this.rawEvents.filter((ev) => !rawIds.has(ev.id));
    } else {
      this.rawEvents = this.rawEvents.filter((ev) => ev.id !== eventId);
    }
  }
}

export class InMemoryTaskRepository implements TaskRepository {
  private tasks: TaskItem[] = INITIAL_TASKS.map((t) => ({ ...t }));

  async listTasks(): Promise<TaskItem[]> {
    return this.tasks.map((t) => ({ ...t }));
  }

  async toggleTask(taskId: string): Promise<TaskItem> {
    const target = this.tasks.find((t) => t.id === taskId);
    if (!target) throw new Error(`Task ${taskId} not found`);
    target.completed = !target.completed;
    return { ...target };
  }

  async createTask(input: Omit<TaskItem, 'id' | 'completed'>): Promise<TaskItem> {
    const newTask: TaskItem = {
      ...input,
      id: uid('task'),
      completed: false,
    };
    this.tasks = [newTask, ...this.tasks];
    return { ...newTask };
  }

  async deleteTask(taskId: string): Promise<void> {
    this.tasks = this.tasks.filter((t) => t.id !== taskId);
  }
}

export class InMemoryMealRepository implements MealRepository {
  private meals: MealPlanEntry[];

  constructor(anchorDate = new Date()) {
    this.meals = createInitialMealPlan(anchorDate);
  }

  async listMeals(weekDateKeys: string[]): Promise<MealPlanEntry[]> {
    const keySet = new Set(weekDateKeys);
    return this.meals
      .filter((m) => keySet.has(m.dateKey))
      .map((m) => ({ ...m }));
  }

  async upsertMeal(
    entry: Omit<MealPlanEntry, 'id'> & { id?: string }
  ): Promise<MealPlanEntry> {
    const existingIdx = this.meals.findIndex(
      (m) =>
        (entry.id && m.id === entry.id) ||
        (m.dateKey === entry.dateKey && m.mealType === entry.mealType)
    );

    if (existingIdx >= 0) {
      const updated: MealPlanEntry = {
        ...this.meals[existingIdx],
        ...entry,
        id: this.meals[existingIdx].id,
      };
      this.meals[existingIdx] = updated;
      return { ...updated };
    }

    const created: MealPlanEntry = {
      ...entry,
      id: uid('meal'),
    };
    this.meals.push(created);
    return { ...created };
  }

  async deleteMeal(mealId: string): Promise<void> {
    this.meals = this.meals.filter((m) => m.id !== mealId);
  }
}

export class InMemoryShoppingRepository implements ShoppingRepository {
  private items: ShoppingItem[] = INITIAL_SHOPPING_ITEMS.map((i) => ({ ...i }));

  async listItems(): Promise<ShoppingItem[]> {
    return this.items.map((i) => ({ ...i }));
  }

  async addItem(
    input: Omit<ShoppingItem, 'id' | 'checked'>
  ): Promise<ShoppingItem> {
    const created: ShoppingItem = {
      ...input,
      id: uid('shop'),
      checked: false,
    };
    this.items = [created, ...this.items];
    return { ...created };
  }

  async toggleItem(itemId: string): Promise<ShoppingItem> {
    const target = this.items.find((i) => i.id === itemId);
    if (!target) throw new Error(`Shopping item ${itemId} not found`);
    target.checked = !target.checked;
    return { ...target };
  }

  async deleteItem(itemId: string): Promise<void> {
    this.items = this.items.filter((i) => i.id !== itemId);
  }

  async clearChecked(): Promise<void> {
    this.items = this.items.filter((i) => !i.checked);
  }
}

export class MockWeatherService implements WeatherService {
  async getCurrentWeather(): Promise<WeatherData> {
    return { ...MOCK_WEATHER };
  }
}

export class InMemoryBakalariRepository implements BakalariRepository {
  readonly providerName = 'Mock Bakaláři (připraveno pro API v3)';
  private summaries: BakalariChildSummary[] = INITIAL_BAKALARI_SUMMARIES.map(
    (s) => ({
      ...s,
      todayLessons: s.todayLessons.map((l) => ({ ...l })),
      recentMarks: s.recentMarks.map((m) => ({ ...m })),
      homeworks: s.homeworks.map((h) => ({ ...h })),
      notices: s.notices.map((n) => ({ ...n })),
    })
  );

  async getChildSummaries(): Promise<BakalariChildSummary[]> {
    return this.summaries.map((s) => ({
      ...s,
      todayLessons: s.todayLessons.map((l) => ({ ...l })),
      recentMarks: s.recentMarks.map((m) => ({ ...m })),
      homeworks: s.homeworks.map((h) => ({ ...h })),
      notices: s.notices.map((n) => ({ ...n })),
    }));
  }

  async toggleHomework(homeworkId: string): Promise<void> {
    for (const child of this.summaries) {
      const hw = child.homeworks.find((h) => h.id === homeworkId);
      if (hw) {
        hw.completed = !hw.completed;
        return;
      }
    }
  }

  async markNoticeRead(noticeId: string): Promise<void> {
    for (const child of this.summaries) {
      const notice = child.notices.find((n) => n.id === noticeId);
      if (notice) {
        notice.unread = false;
        return;
      }
    }
  }
}
