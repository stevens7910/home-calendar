import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBasket,
  X,
} from 'lucide-react';
import type {
  FamilyMember,
  MealPlanEntry,
  MealType,
  MemberId,
} from '../types/domain';
import {
  addDays,
  formatShortWeekdayCzech,
  formatWeekRangeCzech,
  getWeekDays,
  isSameDay,
  toDateKey,
} from '../utils/dateUtils';

interface MealsViewProps {
  meals: MealPlanEntry[];
  members: FamilyMember[];
  anchorDate: Date;
  onChangeAnchorDate: (date: Date) => void;
  onUpsertMeal: (
    entry: Omit<MealPlanEntry, 'id'> & { id?: string }
  ) => Promise<void>;
  onAddIngredientsToShopping: (ingredients: string[], mealTitle: string) => Promise<void>;
}

const MEAL_TYPES: Array<{ type: MealType; label: string }> = [
  { type: 'breakfast', label: 'Snídaně' },
  { type: 'lunch', label: 'Oběd' },
  { type: 'dinner', label: 'Večeře' },
];

export function MealsView({
  meals,
  members,
  anchorDate,
  onChangeAnchorDate,
  onUpsertMeal,
  onAddIngredientsToShopping,
}: MealsViewProps) {
  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const today = useMemo(() => new Date(), []);
  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const [editingSlot, setEditingSlot] = useState<{
    dateKey: string;
    mealType: MealType;
    existing?: MealPlanEntry;
  } | null>(null);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [assignedMemberId, setAssignedMemberId] = useState<MemberId | ''>('');

  const openEditor = (
    dateKey: string,
    mealType: MealType,
    existing?: MealPlanEntry
  ) => {
    setEditingSlot({ dateKey, mealType, existing });
    setTitle(existing?.title ?? '');
    setNotes(existing?.notes ?? '');
    setIngredientsText((existing?.ingredients ?? []).join(', '));
    setAssignedMemberId(existing?.assignedMemberId ?? '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || !title.trim()) return;

    const ingredients = ingredientsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await onUpsertMeal({
      id: editingSlot.existing?.id,
      dateKey: editingSlot.dateKey,
      mealType: editingSlot.mealType,
      title: title.trim(),
      notes: notes.trim() || undefined,
      ingredients: ingredients.length > 0 ? ingredients : undefined,
      assignedMemberId: assignedMemberId || undefined,
    });
    setEditingSlot(null);
  };

  return (
    <section aria-label="Týdenní jídelníček">
      <div className="view-toolbar">
        <div className="view-toolbar-left">
          <button
            type="button"
            className="btn-icon"
            onClick={() => onChangeAnchorDate(addDays(anchorDate, -7))}
            aria-label="Předchozí týden"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => onChangeAnchorDate(new Date())}
          >
            Tento týden
          </button>
          <button
            type="button"
            className="btn-icon"
            onClick={() => onChangeAnchorDate(addDays(anchorDate, 7))}
            aria-label="Další týden"
          >
            <ChevronRight size={20} />
          </button>
          <h2 className="view-title">
            Jídelníček · {formatWeekRangeCzech(weekDays)}
          </h2>
        </div>
      </div>

      <div className="meals-grid">
        {weekDays.map((day) => {
          const dateKey = toDateKey(day);
          const isToday = isSameDay(day, today);

          return (
            <div
              key={dateKey}
              className={`meal-day-card ${isToday ? 'is-today' : ''}`}
            >
              <div className="meal-day-header">
                <span className="day-weekday">{formatShortWeekdayCzech(day)}</span>
                <span className="day-number">{day.getDate()}</span>
              </div>

              <div className="meal-slots">
                {MEAL_TYPES.map(({ type, label }) => {
                  const entry = meals.find(
                    (m) => m.dateKey === dateKey && m.mealType === type
                  );
                  const chef = entry?.assignedMemberId
                    ? memberMap.get(entry.assignedMemberId)
                    : undefined;

                  return (
                    <div
                      key={type}
                      className="meal-slot-box"
                      onClick={() => openEditor(dateKey, type, entry)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openEditor(dateKey, type, entry);
                        }
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span className="meal-slot-label">{label}</span>
                        {chef && (
                          <span
                            className="event-mini-avatar"
                            style={{ backgroundColor: chef.accentColor }}
                            title={`Vaří ${chef.name}`}
                          >
                            {chef.initial}
                          </span>
                        )}
                      </div>

                      {entry ? (
                        <>
                          <div className="meal-slot-title">{entry.title}</div>
                          {entry.notes && (
                            <div
                              style={{
                                fontSize: '0.72rem',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {entry.notes}
                            </div>
                          )}
                          {entry.ingredients && entry.ingredients.length > 0 && (
                            <button
                              type="button"
                              className="meal-add-shop-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddIngredientsToShopping(
                                  entry.ingredients!,
                                  entry.title
                                );
                              }}
                            >
                              <ShoppingBasket size={12} />
                              <span>Do nákupu ({entry.ingredients.length})</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="meal-slot-empty">+ Naplánovat</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {editingSlot && (
        <div
          className="modal-backdrop"
          onClick={() => setEditingSlot(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                Upravit jídlo ({MEAL_TYPES.find((m) => m.type === editingSlot.mealType)?.label})
              </h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setEditingSlot(null)}
                aria-label="Zavřít"
              >
                <X size={18} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleSave}>
              <label className="form-label">
                Název jídla
                <input
                  className="input-field"
                  type="text"
                  required
                  placeholder="Např. Špagety Bolognese"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <label className="form-label">
                Ingredience (oddělené čárkou – lze jedním klikem přidat do nákupu)
                <input
                  className="input-field"
                  type="text"
                  placeholder="Špagety, Mleté maso, Rajčatové pyré"
                  value={ingredientsText}
                  onChange={(e) => setIngredientsText(e.target.value)}
                />
              </label>

              <div className="form-row-2">
                <label className="form-label">
                  Kdo vaří (volitelné)
                  <select
                    className="input-field"
                    value={assignedMemberId}
                    onChange={(e) =>
                      setAssignedMemberId(e.target.value as MemberId | '')
                    }
                  >
                    <option value="">Nespecifikováno</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-label">
                  Poznámka
                  <input
                    className="input-field"
                    type="text"
                    placeholder="Např. bez ořechů"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingSlot(null)}
                >
                  Zrušit
                </button>
                <button type="submit" className="btn-primary">
                  Uložit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
