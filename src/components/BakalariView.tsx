import { useMemo } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Check,
  Clock,
  Mail,
  School,
} from 'lucide-react';
import type {
  BakalariChildSummary,
  FamilyMember,
  MemberId,
} from '../types/domain';

interface BakalariViewProps {
  summaries: BakalariChildSummary[];
  members: FamilyMember[];
  activeMemberIds: MemberId[];
  onToggleHomework: (homeworkId: string) => Promise<void>;
  onMarkNoticeRead: (noticeId: string) => Promise<void>;
}

export function BakalariView({
  summaries,
  members,
  activeMemberIds,
  onToggleHomework,
  onMarkNoticeRead,
}: BakalariViewProps) {
  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  // Respect top family filter if any child is selected; if only parents are selected, show all kids
  const visibleSummaries = useMemo(() => {
    const filtered = summaries.filter((s) =>
      activeMemberIds.includes(s.memberId)
    );
    return filtered.length > 0 ? filtered : summaries;
  }, [summaries, activeMemberIds]);

  return (
    <section aria-label="Přehled ze školy – Bakaláři">
      <div className="view-toolbar">
        <div className="view-toolbar-left">
          <h2 className="view-title">Bakaláři · Školní přehled dětí</h2>
        </div>
        <div className="view-toolbar-right">
          <span className="bakalari-status-pill">
            <School size={15} />
            <span>Mock data · Připraveno pro Bakaláři API v3</span>
          </span>
        </div>
      </div>

      <div className="bakalari-children-grid">
        {visibleSummaries.map((child) => {
          const member = memberMap.get(child.memberId);
          if (!member) return null;

          const pendingHwCount = child.homeworks.filter((h) => !h.completed).length;
          const unreadNoticesCount = child.notices.filter((n) => n.unread).length;

          return (
            <article key={child.memberId} className="bakalari-child-card">
              {/* Pastel Child Header */}
              <div
                className="bakalari-child-header"
                style={{
                  backgroundColor: member.bgColor,
                  borderBottom: `1px solid ${member.borderColor}`,
                }}
              >
                <div className="member-task-identity">
                  <div
                    className="member-avatar-lg"
                    style={{ backgroundColor: member.accentColor }}
                  >
                    {member.initial}
                  </div>
                  <div>
                    <div className="bakalari-child-name">
                      {member.name} · {child.className}
                    </div>
                    <div className="bakalari-child-school">
                      {child.schoolName}
                    </div>
                  </div>
                </div>

                <div className="bakalari-header-stats">
                  <div className="bakalari-stat-chip" title="Studijní průměr">
                    <Award size={14} style={{ color: member.accentColor }} />
                    <span>Průměr {child.averageGrade}</span>
                  </div>
                </div>
              </div>

              <div className="bakalari-child-body">
                {/* 1. Today's Timetable */}
                <div className="bakalari-section">
                  <div className="bakalari-section-title">
                    <Clock size={16} />
                    <span>Dnešní rozvrh</span>
                  </div>
                  <div className="bakalari-lessons-row">
                    {child.todayLessons.map((lesson) => {
                      const isChanged = lesson.changeType !== 'normal';
                      return (
                        <div
                          key={lesson.id}
                          className={`bakalari-lesson-chip ${
                            isChanged ? 'changed' : ''
                          }`}
                          title={lesson.changeNote ?? `${lesson.subject} (${lesson.teacher})`}
                        >
                          <div className="bakalari-lesson-top">
                            <span className="bakalari-lesson-hour">
                              {lesson.hourIndex}.
                            </span>
                            <span className="bakalari-lesson-room">
                              {lesson.room}
                            </span>
                          </div>
                          <div className="bakalari-lesson-short">
                            {lesson.subjectShort}
                          </div>
                          <div className="bakalari-lesson-time">
                            {lesson.timeRange.split(' – ')[0]}
                          </div>
                          {isChanged && (
                            <div className="bakalari-lesson-change-tag">
                              <AlertCircle size={10} />
                              <span>Změna</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {child.todayLessons.some((l) => l.changeNote) && (
                    <div className="bakalari-change-notes">
                      {child.todayLessons
                        .filter((l) => l.changeNote)
                        .map((l) => (
                          <div key={l.id} className="bakalari-change-note-item">
                            <AlertCircle size={13} />
                            <span>
                              <strong>{l.subject}:</strong> {l.changeNote}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* 2. Recent Marks + Homework two-column split on wide cards */}
                <div className="bakalari-two-col">
                  {/* Marks */}
                  <div className="bakalari-section">
                    <div className="bakalari-section-title">
                      <Award size={16} />
                      <span>Poslední známky</span>
                    </div>
                    <div className="bakalari-list">
                      {child.recentMarks.map((mark) => (
                        <div key={mark.id} className="bakalari-mark-row">
                          <div
                            className="bakalari-grade-badge"
                            style={{
                              backgroundColor: member.bgColor,
                              color: member.accentColor,
                              borderColor: member.borderColor,
                            }}
                          >
                            {mark.markText}
                          </div>
                          <div className="bakalari-mark-info">
                            <div className="bakalari-mark-subject">
                              <span>{mark.subject}</span>
                              {mark.isNew && (
                                <span className="bakalari-new-pill">Nová</span>
                              )}
                            </div>
                            <div className="bakalari-mark-caption">
                              {mark.caption}
                            </div>
                            <div className="bakalari-mark-meta">
                              {mark.dateLabel} · váha {mark.weight}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Homeworks */}
                  <div className="bakalari-section">
                    <div className="bakalari-section-title">
                      <BookOpen size={16} />
                      <span>
                        Domácí úkoly{' '}
                        {pendingHwCount > 0 ? `(${pendingHwCount} zbývá)` : '(vše hotovo)'}
                      </span>
                    </div>
                    <div className="bakalari-list">
                      {child.homeworks.map((hw) => (
                        <button
                          key={hw.id}
                          type="button"
                          className={`bakalari-hw-row ${hw.completed ? 'completed' : ''}`}
                          onClick={() => onToggleHomework(hw.id)}
                        >
                          <span
                            className="task-checkbox"
                            style={
                              hw.completed
                                ? {
                                    backgroundColor: member.accentColor,
                                    borderColor: member.accentColor,
                                    color: '#fff',
                                  }
                                : undefined
                            }
                          >
                            {hw.completed && <Check size={14} strokeWidth={3} />}
                          </span>
                          <div style={{ flex: 1, textAlign: 'left' }}>
                            <div className="bakalari-hw-head">
                              <span className="bakalari-hw-subject">
                                {hw.subject}
                              </span>
                              <span className="bakalari-hw-due">
                                Do: {hw.dueLabel}
                              </span>
                            </div>
                            <div className="bakalari-hw-content">
                              {hw.content}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. Komens / School Notices */}
                <div className="bakalari-section">
                  <div className="bakalari-section-title">
                    <Mail size={16} />
                    <span>
                      Komens · Zprávy ze školy
                      {unreadNoticesCount > 0 && ` (${unreadNoticesCount} nepřečtené)`}
                    </span>
                  </div>
                  <div className="bakalari-list">
                    {child.notices.map((notice) => (
                      <button
                        key={notice.id}
                        type="button"
                        className={`bakalari-notice-row ${
                          notice.unread ? 'unread' : ''
                        }`}
                        onClick={() => onMarkNoticeRead(notice.id)}
                      >
                        <div className="bakalari-notice-top">
                          <span className="bakalari-notice-title">
                            {notice.unread && (
                              <span
                                className="bakalari-unread-dot"
                                style={{ backgroundColor: member.accentColor }}
                              />
                            )}
                            {notice.title}
                          </span>
                          <span className="bakalari-notice-date">
                            {notice.dateLabel}
                          </span>
                        </div>
                        <div className="bakalari-notice-from">{notice.from}</div>
                        <div className="bakalari-notice-preview">
                          {notice.preview}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
