import { useState } from 'react';
import { Check, Plus, Star, Trash2, X } from 'lucide-react';
import type {
  FamilyMember,
  MemberId,
  TaskFrequency,
  TaskItem,
} from '../types/domain';

interface TasksViewProps {
  tasks: TaskItem[];
  members: FamilyMember[];
  activeMemberIds: MemberId[];
  onToggleTask: (taskId: string) => Promise<void>;
  onCreateTask: (input: Omit<TaskItem, 'id' | 'completed'>) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
}

const TIME_LABELS: Record<NonNullable<TaskItem['timeOfDay']>, string> = {
  morning: 'Ráno',
  afternoon: 'Odpoledne',
  evening: 'Večer',
};

const FREQ_LABELS: Record<TaskFrequency, string> = {
  daily: 'Denně',
  weekly: 'Týdně',
  once: 'Jednorázově',
};

export function TasksView({
  tasks,
  members,
  activeMemberIds,
  onToggleTask,
  onCreateTask,
  onDeleteTask,
}: TasksViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [memberId, setMemberId] = useState<MemberId>('vojta');
  const [points, setPoints] = useState(10);
  const [frequency, setFrequency] = useState<TaskFrequency>('daily');
  const [timeOfDay, setTimeOfDay] = useState<'morning' | 'afternoon' | 'evening'>(
    'afternoon'
  );

  const visibleMembers = members.filter((m) => activeMemberIds.includes(m.id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onCreateTask({
      title: title.trim(),
      memberId,
      points,
      frequency,
      timeOfDay,
    });
    setTitle('');
    setIsModalOpen(false);
  };

  return (
    <section aria-label="Rodinné úkoly">
      <div className="view-toolbar">
        <div className="view-toolbar-left">
          <h2 className="view-title">Rodinné úkoly & hvězdičky</h2>
        </div>
        <div className="view-toolbar-right">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsModalOpen(true)}
          >
            <Plus size={18} />
            <span>Přidat úkol</span>
          </button>
        </div>
      </div>

      <div className="tasks-board">
        {visibleMembers.map((member) => {
          const memberTasks = tasks.filter((t) => t.memberId === member.id);
          const completedTasks = memberTasks.filter((t) => t.completed);
          const earnedPoints = completedTasks.reduce((sum, t) => sum + t.points, 0);
          const progress =
            memberTasks.length > 0
              ? Math.round((completedTasks.length / memberTasks.length) * 100)
              : 0;

          return (
            <div key={member.id} className="member-task-column">
              <div style={{ backgroundColor: member.bgColor }}>
                <div className="member-task-header">
                  <div className="member-task-identity">
                    <div
                      className="member-avatar-lg"
                      style={{ backgroundColor: member.accentColor }}
                    >
                      {member.initial}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>
                        {member.name}
                      </div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: 'var(--text-secondary)',
                          fontWeight: 600,
                        }}
                      >
                        {completedTasks.length} z {memberTasks.length} hotovo
                      </div>
                    </div>
                  </div>

                  <div className="member-stars-pill" title="Získané hvězdičky">
                    <Star size={15} fill="#E5A93C" color="#E5A93C" />
                    <span>{earnedPoints}</span>
                  </div>
                </div>

                <div className="task-progress-track">
                  <div
                    className="task-progress-fill"
                    style={{
                      width: `${progress}%`,
                      backgroundColor: member.accentColor,
                    }}
                  />
                </div>
              </div>

              <div className="task-list">
                {memberTasks.length === 0 ? (
                  <div className="day-empty-hint">Žádné úkoly</div>
                ) : (
                  memberTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`task-card ${task.completed ? 'completed' : ''}`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          flex: 1,
                          textAlign: 'left',
                        }}
                      >
                        <span
                          className="task-checkbox"
                          style={
                            task.completed
                              ? { backgroundColor: member.accentColor }
                              : undefined
                          }
                        >
                          {task.completed && <Check size={15} strokeWidth={3} />}
                        </span>
                        <div>
                          <div className="task-title">{task.title}</div>
                          <div className="task-meta">
                            {FREQ_LABELS[task.frequency]}
                            {task.timeOfDay
                              ? ` · ${TIME_LABELS[task.timeOfDay]}`
                              : ''}{' '}
                            · +{task.points} ★
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={`Smazat úkol ${task.title}`}
                        style={{ color: 'var(--text-muted)', padding: 4 }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div
          className="modal-backdrop"
          onClick={() => setIsModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Nový úkol</h3>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setIsModalOpen(false)}
                aria-label="Zavřít"
              >
                <X size={18} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleSubmit}>
              <label className="form-label">
                Název úkolu
                <input
                  className="input-field"
                  type="text"
                  required
                  placeholder="Např. Vysát obývák"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>

              <div className="form-row-2">
                <label className="form-label">
                  Člen rodiny
                  <select
                    className="input-field"
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value as MemberId)}
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-label">
                  Hvězdičky
                  <input
                    className="input-field"
                    type="number"
                    min={5}
                    max={50}
                    step={5}
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                  />
                </label>
              </div>

              <div className="form-row-2">
                <label className="form-label">
                  Opakování
                  <select
                    className="input-field"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as TaskFrequency)}
                  >
                    <option value="daily">Denně</option>
                    <option value="weekly">Týdně</option>
                    <option value="once">Jednorázově</option>
                  </select>
                </label>

                <label className="form-label">
                  Část dne
                  <select
                    className="input-field"
                    value={timeOfDay}
                    onChange={(e) =>
                      setTimeOfDay(
                        e.target.value as 'morning' | 'afternoon' | 'evening'
                      )
                    }
                  >
                    <option value="morning">Ráno</option>
                    <option value="afternoon">Odpoledne</option>
                    <option value="evening">Večer</option>
                  </select>
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Zrušit
                </button>
                <button type="submit" className="btn-primary">
                  Přidat úkol
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
