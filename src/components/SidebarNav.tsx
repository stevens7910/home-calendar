import {
  CalendarDays,
  CheckSquare,
  GraduationCap,
  Home,
  ShoppingCart,
  UtensilsCrossed,
} from 'lucide-react';
import type { AppTab } from '../types/domain';

interface SidebarNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  openTaskCount: number;
  openShoppingCount: number;
  bakalariAlertCount: number;
  calendarProviderName: string;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: typeof CalendarDays;
}> = [
  { id: 'calendar', label: 'Kalendář', icon: CalendarDays },
  { id: 'tasks', label: 'Úkoly', icon: CheckSquare },
  { id: 'meals', label: 'Jídelníček', icon: UtensilsCrossed },
  { id: 'shopping', label: 'Nákup', icon: ShoppingCart },
  { id: 'bakalari', label: 'Bakaláři', icon: GraduationCap },
];

export function SidebarNav({
  activeTab,
  onSelectTab,
  openTaskCount,
  openShoppingCount,
  bakalariAlertCount,
  calendarProviderName,
}: SidebarNavProps) {
  return (
    <aside className="sidebar-nav" aria-label="Hlavní navigace">
      <div className="sidebar-brand">
        <div className="sidebar-logo" aria-hidden="true">
          <Home size={24} strokeWidth={2.3} />
        </div>
        <span className="sidebar-brand-label">Novákovi</span>
      </div>

      <nav className="sidebar-tabs">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const badge =
            id === 'tasks'
              ? openTaskCount
              : id === 'shopping'
                ? openShoppingCount
                : id === 'bakalari'
                  ? bakalariAlertCount
                  : 0;

          return (
            <button
              key={id}
              type="button"
              className={`sidebar-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={24} strokeWidth={isActive ? 2.4 : 2} />
              <span className="sidebar-tab-label">{label}</span>
              {badge > 0 && (
                <span className="sidebar-badge" aria-label={`${badge} zbývá`}>
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div
          className="sync-pill"
          title={`Datový zdroj: ${calendarProviderName}. Připraveno pro napojení Google Calendar API.`}
        >
          <span className="sync-dot" aria-hidden="true" />
          <span>Mock data</span>
        </div>
      </div>
    </aside>
  );
}
