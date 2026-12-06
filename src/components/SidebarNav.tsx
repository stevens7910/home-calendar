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
  isGoogleConnected: boolean;
  onOpenGoogleConnect: () => void;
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
  isGoogleConnected,
  onOpenGoogleConnect,
}: SidebarNavProps) {
  return (
    <aside className="sidebar-nav" aria-label="Hlavní navigace">
      <div className="sidebar-brand">
        <div className="sidebar-logo" aria-hidden="true">
          <Home size={24} strokeWidth={2.3} />
        </div>
        <span className="sidebar-brand-label">Rodina</span>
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
        <button
          type="button"
          className="sync-pill"
          onClick={onOpenGoogleConnect}
          title={
            isGoogleConnected
              ? 'Připojeno ke Google Kalendáři – klikněte pro nastavení'
              : 'Přihlásit se ke Google Kalendáři'
          }
        >
          <span
            className="sync-dot"
            style={{
              backgroundColor: isGoogleConnected ? '#3fa372' : '#d97746',
              boxShadow: isGoogleConnected
                ? '0 0 0 3px rgba(63, 163, 114, 0.2)'
                : '0 0 0 3px rgba(217, 119, 70, 0.2)',
            }}
            aria-hidden="true"
          />
          <span>{isGoogleConnected ? 'Google' : 'Přihlásit'}</span>
        </button>
      </div>
    </aside>
  );
}
