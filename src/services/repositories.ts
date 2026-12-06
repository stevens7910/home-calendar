import type {
  BakalariChildSummary,
  CalendarEvent,
  CreateCalendarEventInput,
  FamilyMember,
  MealPlanEntry,
  ShoppingItem,
  TaskItem,
  WeatherData,
} from '../types/domain';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface FamilyRepository {
  getMembers(): Promise<FamilyMember[]>;
}

/**
 * Calendar repository abstraction.
 * UI components consume deduplicated `CalendarEvent` objects regardless of
 * whether they come from in-memory mocks or Google Calendar API v3.
 */
export interface CalendarRepository {
  readonly providerName: string;
  listEvents(range: DateRange): Promise<CalendarEvent[]>;
  createEvent(input: CreateCalendarEventInput): Promise<CalendarEvent>;
  deleteEvent(eventId: string): Promise<void>;
}

export interface TaskRepository {
  listTasks(): Promise<TaskItem[]>;
  toggleTask(taskId: string): Promise<TaskItem>;
  createTask(input: Omit<TaskItem, 'id' | 'completed'>): Promise<TaskItem>;
  deleteTask(taskId: string): Promise<void>;
}

export interface MealRepository {
  listMeals(weekDateKeys: string[]): Promise<MealPlanEntry[]>;
  upsertMeal(entry: Omit<MealPlanEntry, 'id'> & { id?: string }): Promise<MealPlanEntry>;
  deleteMeal(mealId: string): Promise<void>;
}

export interface ShoppingRepository {
  listItems(): Promise<ShoppingItem[]>;
  addItem(input: Omit<ShoppingItem, 'id' | 'checked'>): Promise<ShoppingItem>;
  toggleItem(itemId: string): Promise<ShoppingItem>;
  deleteItem(itemId: string): Promise<void>;
  clearChecked(): Promise<void>;
}

export interface WeatherService {
  getCurrentWeather(): Promise<WeatherData>;
}

export interface BakalariRepository {
  readonly providerName: string;
  getChildSummaries(): Promise<BakalariChildSummary[]>;
  toggleHomework(homeworkId: string): Promise<void>;
  markNoticeRead(noticeId: string): Promise<void>;
}

export interface DataServices {
  family: FamilyRepository;
  calendar: CalendarRepository;
  tasks: TaskRepository;
  meals: MealRepository;
  shopping: ShoppingRepository;
  weather: WeatherService;
  bakalari: BakalariRepository;
}
