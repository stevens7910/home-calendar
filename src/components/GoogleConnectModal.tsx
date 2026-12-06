import { useState } from 'react';
import {
  CheckCircle2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  CalendarMappingsRecord,
  GoogleSession,
} from '../services/googleAuth';
import type { FamilyMember, MemberId } from '../types/domain';

interface GoogleConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: GoogleSession | null;
  clientId: string;
  mappings: CalendarMappingsRecord;
  members: FamilyMember[];
  isLoading: boolean;
  error: string | null;
  onSignIn: (clientId: string) => Promise<void>;
  onSignOut: () => void;
  onRefresh: () => Promise<void>;
  onUpdateMapping: (
    calendarId: string,
    patch: { enabled?: boolean; memberId?: MemberId }
  ) => void;
}

export function GoogleConnectModal({
  isOpen,
  onClose,
  session,
  clientId,
  mappings,
  members,
  isLoading,
  error,
  onSignIn,
  onSignOut,
  onRefresh,
  onUpdateMapping,
}: GoogleConnectModalProps) {
  const [inputClientId, setInputClientId] = useState(clientId);

  if (!isOpen) return null;

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://stevens7910.github.io';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSignIn(inputClientId);
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Připojení Google Kalendáře"
    >
      <div
        className="modal-card"
        style={{ maxWidth: 560 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 className="modal-title">Google Kalendář · Přihlášení</h3>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Zavřít"
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: 12,
            borderRadius: 14,
            background: '#E8F6EE',
            border: '1px solid #C2E5D0',
            fontSize: '0.8rem',
            color: '#1F5D3D',
            marginBottom: 14,
            lineHeight: 1.45,
          }}
        >
          <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Soukromí na 1. místě:</strong> Události se načítají přímo z
            Google do tohoto prohlížeče a nikam se neukládají. V GitHub
            repozitáři nejsou žádná vaše osobní data.
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: 11,
              borderRadius: 14,
              background: '#FFF0EE',
              border: '1px solid #F5C2BC',
              color: '#B83227',
              fontSize: '0.82rem',
              fontWeight: 600,
              marginBottom: 14,
            }}
          >
            {error}
          </div>
        )}

        {session ? (
          <div className="form-stack">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: 12,
                borderRadius: 14,
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-soft)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} color="#277F53" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    Přihlášeno jako {session.email}
                  </div>
                  <div
                    style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}
                  >
                    Duplicitní události mezi kalendáři se automaticky slučují.
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={onRefresh}
                disabled={isLoading}
              >
                <RefreshCw size={15} />
                <span>Obnovit</span>
              </button>
            </div>

            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: 4 }}>
              Vyberte kalendáře a přiřaďte výchozího člena rodiny:
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                maxHeight: 240,
                overflowY: 'auto',
              }}
            >
              {session.calendars.map((cal) => {
                const map = mappings[cal.id] ?? {
                  enabled: true,
                  memberId: 'tata' as MemberId,
                };
                return (
                  <div
                    key={cal.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '9px 12px',
                      borderRadius: 14,
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-soft)',
                    }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        flex: 1,
                        cursor: 'pointer',
                        fontSize: '0.86rem',
                        fontWeight: 600,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={map.enabled}
                        onChange={(e) =>
                          onUpdateMapping(cal.id, { enabled: e.target.checked })
                        }
                      />
                      <span>
                        {cal.summary}
                        {cal.primary ? ' (hlavní)' : ''}
                      </span>
                    </label>

                    <select
                      className="input-field"
                      style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                      value={map.memberId}
                      disabled={!map.enabled}
                      onChange={(e) =>
                        onUpdateMapping(cal.id, {
                          memberId: e.target.value as MemberId,
                        })
                      }
                    >
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                style={{ color: '#C53030' }}
                onClick={onSignOut}
              >
                <LogOut size={16} />
                <span>Odhlásit se</span>
              </button>
              <button type="button" className="btn-primary" onClick={onClose}>
                Hotovo
              </button>
            </div>
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit}>
            <label className="form-label">
              Google OAuth Client ID (uloží se jen lokálně na tomto zařízení)
              <input
                className="input-field"
                type="text"
                required
                placeholder="1234567890-abcdefg.apps.googleusercontent.com"
                value={inputClientId}
                onChange={(e) => setInputClientId(e.target.value)}
              />
            </label>

            <details
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-soft)',
                borderRadius: 14,
                padding: '10px 12px',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                lineHeight: 1.5,
              }}
            >
              <summary
                style={{
                  cursor: 'pointer',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                }}
              >
                Jak získat OAuth Client ID (jednorázově, 2 minuty)
              </summary>
              <ol style={{ margin: '8px 0 0 0', paddingLeft: 18 }}>
                <li>
                  Otevřete <strong>Google Cloud Console</strong> →{' '}
                  <em>APIs &amp; Services → Library</em> a povolte{' '}
                  <strong>Google Calendar API</strong>.
                </li>
                <li>
                  V <em>OAuth consent screen</em> vyberte <strong>External</strong>{' '}
                  a přidejte svůj e-mail do <strong>Test users</strong>.
                </li>
                <li>
                  V <em>Credentials → Create Credentials → OAuth client ID</em>{' '}
                  vyberte <strong>Web application</strong> a do{' '}
                  <em>Authorized JavaScript origins</em> přidejte:
                  <div
                    style={{
                      marginTop: 4,
                      fontFamily: 'monospace',
                      background: '#fff',
                      padding: '4px 8px',
                      borderRadius: 8,
                      border: '1px solid var(--border-soft)',
                    }}
                  >
                    {currentOrigin}
                  </div>
                </li>
                <li>Zkopírujte vygenerované Client ID a vložte ho výše.</li>
              </ol>
            </details>

            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Zrušit
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={isLoading || !inputClientId.trim()}
              >
                <LogIn size={16} />
                <span>
                  {isLoading ? 'Přihlašuji...' : 'Přihlásit přes Google'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
