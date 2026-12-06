import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
} from 'lucide-react';
import type { FamilyMember, MemberId, WeatherData } from '../types/domain';
import { formatFullDateCzech } from '../utils/dateUtils';

interface TopHeaderProps {
  members: FamilyMember[];
  activeMemberIds: MemberId[];
  onToggleMember: (id: MemberId) => void;
  onSelectAllMembers: () => void;
  weather: WeatherData | null;
}

function WeatherIcon({ code }: { code: WeatherData['conditionCode'] }) {
  switch (code) {
    case 'sunny':
      return <Sun size={20} />;
    case 'cloudy':
      return <Cloud size={20} />;
    case 'rain':
      return <CloudRain size={20} />;
    case 'snow':
      return <CloudSnow size={20} />;
    default:
      return <CloudSun size={20} />;
  }
}

export function TopHeader({
  members,
  activeMemberIds,
  onToggleMember,
  onSelectAllMembers,
  weather,
}: TopHeaderProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const allSelected = activeMemberIds.length === members.length;

  return (
    <header className="top-header">
      <div className="header-clock-block">
        <div className="header-clock" aria-label={`Aktuální čas ${hours}:${minutes}`}>
          {hours}
          <span className="clock-colon">:</span>
          {minutes}
        </div>
        <div className="header-date-stack">
          <div className="header-date">{formatFullDateCzech(now)}</div>
          <div className="header-subtitle">Rodinný přehled · Tablet režim</div>
        </div>
      </div>

      <div className="header-right-cluster">
        {weather && (
          <div className="weather-card" aria-label="Aktuální počasí">
            <div className="weather-icon-wrap" aria-hidden="true">
              <WeatherIcon code={weather.conditionCode} />
            </div>
            <div>
              <div className="weather-temp">{weather.temperatureC}°C</div>
              <div className="weather-meta">
                {weather.location} · {weather.condition} ({weather.lowC}° / {weather.highC}°)
              </div>
            </div>
          </div>
        )}

        <div
          className="member-filter-bar"
          role="group"
          aria-label="Filtrovat členy rodiny"
        >
          <button
            type="button"
            className={`member-all-btn ${allSelected ? 'all-active' : ''}`}
            onClick={onSelectAllMembers}
          >
            Všichni
          </button>

          {members.map((member) => {
            const isActive = activeMemberIds.includes(member.id);
            return (
              <button
                key={member.id}
                type="button"
                className={`member-filter-chip ${isActive ? 'active' : 'inactive'}`}
                onClick={() => onToggleMember(member.id)}
                aria-pressed={isActive}
                style={{
                  backgroundColor: member.bgColor,
                  borderColor: isActive ? member.borderColor : 'transparent',
                  color: member.accentColor,
                }}
              >
                <span
                  className="member-avatar-dot"
                  style={{ backgroundColor: member.accentColor }}
                >
                  {member.initial}
                </span>
                <span>{member.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
