import {
  InMemoryBakalariRepository,
  InMemoryCalendarRepository,
  InMemoryFamilyRepository,
  InMemoryMealRepository,
  InMemoryShoppingRepository,
  InMemoryTaskRepository,
  MockWeatherService,
} from './mockRepositories';
import type { DataServices } from './repositories';

/**
 * Central service container.
 *
 * To switch Calendar to Google Calendar API v3 in the future, replace
 * `calendar: new InMemoryCalendarRepository()` with `new GoogleCalendarRepository(...)`
 * without changing any UI component.
 */
export function createDataServices(): DataServices {
  const now = new Date();
  return {
    family: new InMemoryFamilyRepository(),
    calendar: new InMemoryCalendarRepository(now),
    tasks: new InMemoryTaskRepository(),
    meals: new InMemoryMealRepository(now),
    shopping: new InMemoryShoppingRepository(),
    weather: new MockWeatherService(),
    bakalari: new InMemoryBakalariRepository(),
  };
}

export const dataServices: DataServices = createDataServices();
