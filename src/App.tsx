import { useCallback, useEffect, useMemo, useState } from 'react';
import { BakalariView } from './components/BakalariView';
import { CalendarView } from './components/CalendarView';
import { GoogleConnectModal } from './components/GoogleConnectModal';
import { MealsView } from './components/MealsView';
import { ShoppingView } from './components/ShoppingView';
import { SidebarNav } from './components/SidebarNav';
import { TasksView } from './components/TasksView';
import { TopHeader } from './components/TopHeader';
import { dataServices } from './services/dataProvider';
import {
  buildDefaultMappings,
  getSavedCalendarMappings,
  getSavedGoogleClientId,
  saveCalendarMappings,
  signInWithGoogle,
  signOutGoogle,
  type CalendarMappingsRecord,
  type GoogleSession,
} from './services/googleAuth';
import { GoogleCalendarRepository } from './services/googleCalendarAdapter';
import type {
  AppTab,
  BakalariChildSummary,
  CalendarEvent,
  CalendarViewMode,
  CreateCalendarEventInput,
  FamilyMember,
  MealPlanEntry,
  MemberId,
  ShoppingItem,
  TaskItem,
  WeatherData,
} from './types/domain';
import {
  addDays,
  endOfDay,
  getWeekDays,
  startOfWeekMonday,
  toDateKey,
} from './utils/dateUtils';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('calendar');
  const [calendarViewMode, setCalendarViewMode] =
    useState<CalendarViewMode>('week');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());

  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [activeMemberIds, setActiveMemberIds] = useState<MemberId[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [meals, setMeals] = useState<MealPlanEntry[]>([]);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [bakalariSummaries, setBakalariSummaries] = useState<
    BakalariChildSummary[]
  >([]);
  const [toast, setToast] = useState<string | null>(null);

  // Google Calendar OAuth2 state (strictly client-side, never committed)
  const [googleSession, setGoogleSession] = useState<GoogleSession | null>(null);
  const [googleClientId, setGoogleClientId] = useState<string>(() =>
    getSavedGoogleClientId()
  );
  const [calendarMappings, setCalendarMappings] =
    useState<CalendarMappingsRecord>(() => getSavedCalendarMappings());
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  // Initial static / global data load
  useEffect(() => {
    let mounted = true;
    async function loadInitial() {
      const [
        loadedMembers,
        loadedWeather,
        loadedTasks,
        loadedShopping,
        loadedBakalari,
      ] = await Promise.all([
        dataServices.family.getMembers(),
        dataServices.weather.getCurrentWeather(),
        dataServices.tasks.listTasks(),
        dataServices.shopping.listItems(),
        dataServices.bakalari.getChildSummaries(),
      ]);
      if (!mounted) return;
      setMembers(loadedMembers);
      setActiveMemberIds(loadedMembers.map((m) => m.id));
      setWeather(loadedWeather);
      setTasks(loadedTasks);
      setShoppingItems(loadedShopping);
      setBakalariSummaries(loadedBakalari);
    }
    loadInitial();
    return () => {
      mounted = false;
    };
  }, []);

  // Date range for current week (used by both Calendar & Meals)
  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const weekDateKeys = useMemo(() => weekDays.map(toDateKey), [weekDays]);

  const activeCalendarRepo = useMemo(() => {
    if (!googleSession) return dataServices.calendar;

    const sources = googleSession.calendars
      .filter((cal) => calendarMappings[cal.id]?.enabled !== false)
      .map((cal) => ({
        calendarId: cal.id,
        memberId: calendarMappings[cal.id]?.memberId ?? ('tata' as MemberId),
      }));

    return new GoogleCalendarRepository({
      getAccessToken: async () => googleSession.accessToken,
      sources,
    });
  }, [googleSession, calendarMappings]);

  const refreshEvents = useCallback(async () => {
    const start = startOfWeekMonday(anchorDate);
    const end = endOfDay(addDays(start, 6));
    try {
      const list = await activeCalendarRepo.listEvents({ start, end });
      setEvents(list);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Chyba při načítání kalendáře.';
      setGoogleError(msg);
      showToast(msg);
    }
  }, [anchorDate, activeCalendarRepo, showToast]);

  const refreshMeals = useCallback(async () => {
    const list = await dataServices.meals.listMeals(weekDateKeys);
    setMeals(list);
  }, [weekDateKeys]);

  useEffect(() => {
    refreshEvents();
  }, [refreshEvents]);

  useEffect(() => {
    refreshMeals();
  }, [refreshMeals]);

  // Member filter handlers
  const handleToggleMember = (id: MemberId) => {
    setActiveMemberIds((prev) => {
      if (prev.includes(id)) {
        // Keep at least one member active, or reset to all if last is clicked
        if (prev.length === 1) return members.map((m) => m.id);
        return prev.filter((mId) => mId !== id);
      }
      return [...prev, id];
    });
  };

  const handleSelectAllMembers = () => {
    setActiveMemberIds(members.map((m) => m.id));
  };

  // Google OAuth2 handlers
  const handleGoogleSignIn = async (clientIdInput: string) => {
    setIsGoogleLoading(true);
    setGoogleError(null);
    try {
      const session = await signInWithGoogle(clientIdInput);
      const nextMappings = buildDefaultMappings(
        session.calendars,
        calendarMappings
      );
      saveCalendarMappings(nextMappings);
      setGoogleClientId(clientIdInput.trim());
      setCalendarMappings(nextMappings);
      setGoogleSession(session);
      showToast(`Přihlášeno k Google Kalendáři (${session.email})`);
    } catch (err) {
      setGoogleError(
        err instanceof Error ? err.message : 'Přihlášení se nezdařilo.'
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleSignOut = () => {
    signOutGoogle(googleSession?.accessToken);
    setGoogleSession(null);
    setGoogleError(null);
    showToast('Odhlášeno z Google Kalendáře');
  };

  const handleUpdateCalendarMapping = (
    calendarId: string,
    patch: { enabled?: boolean; memberId?: MemberId }
  ) => {
    setCalendarMappings((prev) => {
      const current = prev[calendarId] ?? {
        enabled: true,
        memberId: 'tata' as MemberId,
      };
      const next: CalendarMappingsRecord = {
        ...prev,
        [calendarId]: { ...current, ...patch },
      };
      saveCalendarMappings(next);
      return next;
    });
  };

  // Calendar CRUD
  const handleCreateEvent = async (input: CreateCalendarEventInput) => {
    await activeCalendarRepo.createEvent(input);
    await refreshEvents();
    showToast(`Událost „${input.title}“ přidána`);
  };

  const handleDeleteEvent = async (eventId: string) => {
    try {
      await activeCalendarRepo.deleteEvent(eventId);
      await refreshEvents();
      showToast('Událost byla odstraněna');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Událost nelze odstranit.'
      );
    }
  };

  // Tasks CRUD
  const handleToggleTask = async (taskId: string) => {
    await dataServices.tasks.toggleTask(taskId);
    setTasks(await dataServices.tasks.listTasks());
  };

  const handleCreateTask = async (input: Omit<TaskItem, 'id' | 'completed'>) => {
    await dataServices.tasks.createTask(input);
    setTasks(await dataServices.tasks.listTasks());
    showToast(`Úkol „${input.title}“ přidán`);
  };

  const handleDeleteTask = async (taskId: string) => {
    await dataServices.tasks.deleteTask(taskId);
    setTasks(await dataServices.tasks.listTasks());
  };

  // Meals CRUD + Shopping bridge
  const handleUpsertMeal = async (
    entry: Omit<MealPlanEntry, 'id'> & { id?: string }
  ) => {
    await dataServices.meals.upsertMeal(entry);
    await refreshMeals();
    showToast(`Jídelníček aktualizován: ${entry.title}`);
  };

  const handleAddIngredientsToShopping = async (
    ingredients: string[],
    mealTitle: string
  ) => {
    for (const ing of ingredients) {
      await dataServices.shopping.addItem({
        name: ing,
        category: 'pantry',
        addedBy: 'mama',
      });
    }
    setShoppingItems(await dataServices.shopping.listItems());
    showToast(`Přidáno ${ingredients.length} položek z „${mealTitle}“ do nákupu`);
  };

  // Shopping CRUD
  const handleAddShoppingItem = async (
    input: Omit<ShoppingItem, 'id' | 'checked'>
  ) => {
    await dataServices.shopping.addItem(input);
    setShoppingItems(await dataServices.shopping.listItems());
  };

  const handleToggleShoppingItem = async (itemId: string) => {
    await dataServices.shopping.toggleItem(itemId);
    setShoppingItems(await dataServices.shopping.listItems());
  };

  const handleDeleteShoppingItem = async (itemId: string) => {
    await dataServices.shopping.deleteItem(itemId);
    setShoppingItems(await dataServices.shopping.listItems());
  };

  const handleClearCheckedShopping = async () => {
    await dataServices.shopping.clearChecked();
    setShoppingItems(await dataServices.shopping.listItems());
    showToast('Nakoupené položky byly odstraněny');
  };

  // Bakaláři actions
  const handleToggleBakalariHomework = async (homeworkId: string) => {
    await dataServices.bakalari.toggleHomework(homeworkId);
    setBakalariSummaries(await dataServices.bakalari.getChildSummaries());
  };

  const handleMarkBakalariNoticeRead = async (noticeId: string) => {
    await dataServices.bakalari.markNoticeRead(noticeId);
    setBakalariSummaries(await dataServices.bakalari.getChildSummaries());
  };

  const openTaskCount = tasks.filter((t) => !t.completed).length;
  const openShoppingCount = shoppingItems.filter((i) => !i.checked).length;
  const bakalariAlertCount = bakalariSummaries.reduce(
    (sum, child) =>
      sum +
      child.homeworks.filter((h) => !h.completed).length +
      child.notices.filter((n) => n.unread).length,
    0
  );

  return (
    <div className="app-shell">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        openTaskCount={openTaskCount}
        openShoppingCount={openShoppingCount}
        bakalariAlertCount={bakalariAlertCount}
        isGoogleConnected={Boolean(googleSession)}
        onOpenGoogleConnect={() => setIsGoogleModalOpen(true)}
      />

      <div className="app-main-column">
        <TopHeader
          members={members}
          activeMemberIds={activeMemberIds}
          onToggleMember={handleToggleMember}
          onSelectAllMembers={handleSelectAllMembers}
          weather={weather}
        />

        <main className="app-content">
          {activeTab === 'calendar' && (
            <CalendarView
              events={events}
              members={members}
              activeMemberIds={activeMemberIds}
              anchorDate={anchorDate}
              viewMode={calendarViewMode}
              isGoogleConnected={Boolean(googleSession)}
              googleEmail={googleSession?.email}
              onOpenGoogleConnect={() => setIsGoogleModalOpen(true)}
              onChangeAnchorDate={setAnchorDate}
              onChangeViewMode={setCalendarViewMode}
              onCreateEvent={handleCreateEvent}
              onDeleteEvent={handleDeleteEvent}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              tasks={tasks}
              members={members}
              activeMemberIds={activeMemberIds}
              onToggleTask={handleToggleTask}
              onCreateTask={handleCreateTask}
              onDeleteTask={handleDeleteTask}
            />
          )}

          {activeTab === 'meals' && (
            <MealsView
              meals={meals}
              members={members}
              anchorDate={anchorDate}
              onChangeAnchorDate={setAnchorDate}
              onUpsertMeal={handleUpsertMeal}
              onAddIngredientsToShopping={handleAddIngredientsToShopping}
            />
          )}

          {activeTab === 'shopping' && (
            <ShoppingView
              items={shoppingItems}
              members={members}
              onAddItem={handleAddShoppingItem}
              onToggleItem={handleToggleShoppingItem}
              onDeleteItem={handleDeleteShoppingItem}
              onClearChecked={handleClearCheckedShopping}
            />
          )}

          {activeTab === 'bakalari' && (
            <BakalariView
              summaries={bakalariSummaries}
              members={members}
              activeMemberIds={activeMemberIds}
              onToggleHomework={handleToggleBakalariHomework}
              onMarkNoticeRead={handleMarkBakalariNoticeRead}
            />
          )}
        </main>
      </div>

      <GoogleConnectModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        session={googleSession}
        clientId={googleClientId}
        mappings={calendarMappings}
        members={members}
        isLoading={isGoogleLoading}
        error={googleError}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleGoogleSignOut}
        onRefresh={refreshEvents}
        onUpdateMapping={handleUpdateCalendarMapping}
      />

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
export default App;
