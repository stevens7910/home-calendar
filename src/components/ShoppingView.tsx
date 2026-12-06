import { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type {
  FamilyMember,
  MemberId,
  ShoppingCategory,
  ShoppingItem,
} from '../types/domain';

interface ShoppingViewProps {
  items: ShoppingItem[];
  members: FamilyMember[];
  onAddItem: (input: Omit<ShoppingItem, 'id' | 'checked'>) => Promise<void>;
  onToggleItem: (itemId: string) => Promise<void>;
  onDeleteItem: (itemId: string) => Promise<void>;
  onClearChecked: () => Promise<void>;
}

const CATEGORIES: Array<{ id: ShoppingCategory; label: string; emoji: string }> = [
  { id: 'produce', label: 'Ovoce & zelenina', emoji: '🥬' },
  { id: 'bakery', label: 'Pečivo', emoji: '🥖' },
  { id: 'dairy', label: 'Mléčné výrobky', emoji: '🥛' },
  { id: 'meat', label: 'Maso & ryby', emoji: '🐟' },
  { id: 'pantry', label: 'Spíž & trvanlivé', emoji: '🍝' },
  { id: 'household', label: 'Drogerie & domácnost', emoji: '🧼' },
];

export function ShoppingView({
  items,
  members,
  onAddItem,
  onToggleItem,
  onDeleteItem,
  onClearChecked,
}: ShoppingViewProps) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState<ShoppingCategory>('produce');
  const [addedBy, setAddedBy] = useState<MemberId>('mama');

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const checkedCount = items.filter((i) => i.checked).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onAddItem({
      name: name.trim(),
      quantity: quantity.trim() || undefined,
      category,
      addedBy,
    });
    setName('');
    setQuantity('');
  };

  return (
    <section aria-label="Nákupní seznam">
      <div className="view-toolbar">
        <div className="view-toolbar-left">
          <h2 className="view-title">
            Nákupní seznam ({items.length - checkedCount} zbývá)
          </h2>
        </div>
        <div className="view-toolbar-right">
          {checkedCount > 0 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={onClearChecked}
            >
              <Trash2 size={16} />
              <span>Smazat nakoupené ({checkedCount})</span>
            </button>
          )}
        </div>
      </div>

      <form className="shopping-quick-add" onSubmit={handleAdd}>
        <input
          className="input-field"
          style={{ flex: '2 1 220px' }}
          type="text"
          placeholder="Přidat položku do nákupu..."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="input-field"
          style={{ flex: '1 1 110px' }}
          type="text"
          placeholder="Množství (např. 2 ks)"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <select
          className="input-field"
          style={{ flex: '1 1 160px' }}
          value={category}
          onChange={(e) => setCategory(e.target.value as ShoppingCategory)}
          aria-label="Kategorie"
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.label}
            </option>
          ))}
        </select>
        <select
          className="input-field"
          style={{ flex: '0 1 120px' }}
          value={addedBy}
          onChange={(e) => setAddedBy(e.target.value as MemberId)}
          aria-label="Přidal člen rodiny"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary">
          <Plus size={18} />
          <span>Přidat</span>
        </button>
      </form>

      <div className="shopping-categories-grid">
        {CATEGORIES.map((cat) => {
          const catItems = items
            .filter((i) => i.category === cat.id)
            .sort((a, b) => Number(a.checked) - Number(b.checked));

          if (catItems.length === 0) return null;

          const remaining = catItems.filter((i) => !i.checked).length;

          return (
            <div key={cat.id} className="shopping-category-card">
              <h3 className="shopping-category-title">
                <span>
                  {cat.emoji} {cat.label}
                </span>
                <span
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                  }}
                >
                  {remaining}/{catItems.length}
                </span>
              </h3>

              {catItems.map((item) => {
                const author = item.addedBy
                  ? memberMap.get(item.addedBy)
                  : undefined;

                return (
                  <div
                    key={item.id}
                    className={`shopping-item-row ${item.checked ? 'checked' : ''}`}
                  >
                    <button
                      type="button"
                      className="shopping-item-main"
                      onClick={() => onToggleItem(item.id)}
                    >
                      <span
                        className="task-checkbox"
                        style={
                          item.checked
                            ? {
                                backgroundColor: '#3FA372',
                                borderColor: '#3FA372',
                                color: '#fff',
                              }
                            : undefined
                        }
                      >
                        {item.checked && <Check size={14} strokeWidth={3} />}
                      </span>
                      <div>
                        <div
                          style={{
                            fontWeight: 600,
                            fontSize: '0.9rem',
                            textDecoration: item.checked
                              ? 'line-through'
                              : 'none',
                          }}
                        >
                          {item.name}
                        </div>
                        {item.quantity && (
                          <div
                            style={{
                              fontSize: '0.74rem',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            {item.quantity}
                          </div>
                        )}
                      </div>
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {author && (
                        <span
                          className="event-mini-avatar"
                          style={{ backgroundColor: author.accentColor }}
                          title={`Přidal(a) ${author.name}`}
                        >
                          {author.initial}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={`Odstranit ${item.name}`}
                        style={{ color: 'var(--text-muted)', padding: 4 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
