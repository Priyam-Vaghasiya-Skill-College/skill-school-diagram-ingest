import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, Clock, Video, Bell, Play, User, Filter, AlertCircle, ChevronRight, CheckCircle2 } from 'lucide-react';
import { ClassSession, SiteContent } from '../types.js';
import { getSessionStatus } from '../sessionStatus.js';

interface ScheduleSectionProps {
  sessions: ClassSession[];
  content?: SiteContent;
  onRemindMe: (subject: string, topic: string) => void;
  onJoinLiveClass: (session: ClassSession) => void;
  onWatchRecording: (session: ClassSession) => void;
}

export const ScheduleSection: React.FC<ScheduleSectionProps> = ({
  sessions,
  content,
  onRemindMe,
  onJoinLiveClass,
  onWatchRecording
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const badge = content?.schedule_badge || 'Live Class Schedule';
  const headline = content?.schedule_headline || 'Weekly Class Timetable';
  const subheadline = content?.schedule_subheadline || 'Interactive live lectures held daily. Replays automatically saved.';

  // Extract unique subjects
  const currentSessions = useMemo(
    () => sessions.map((session) => ({
      ...session,
      status: getSessionStatus(session.date, session.start_time, session.end_time, now)
    })),
    [sessions, now]
  );

  const subjects = useMemo(() => {
    const set = new Set<string>();
    currentSessions.forEach((s) => {
      if (s.subject) set.add(s.subject);
    });
    return ['All', ...Array.from(set)];
  }, [currentSessions]);

  // Filtered sessions
  const filteredSessions = useMemo(() => {
    if (selectedSubject === 'All') return currentSessions;
    return currentSessions.filter((s) => s.subject === selectedSubject);
  }, [currentSessions, selectedSubject]);

  // Group by date
  const groupedSessions = useMemo(() => {
    const map = new Map<string, ClassSession[]>();
    filteredSessions.forEach((s) => {
      const key = s.date;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    });
    return map;
  }, [filteredSessions]);

  const formatDateHeader = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const today = new Date();
        const tomorrow = new Date();
        tomorrow.setDate(today.getDate() + 1);

        const isToday = d.toDateString() === today.toDateString();
        const isTomorrow = d.toDateString() === tomorrow.toDateString();

        const formatted = d.toLocaleDateString('en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'short'
        });

        if (isToday) return `Today (${formatted})`;
        if (isTomorrow) return `Tomorrow (${formatted})`;
        return formatted;
      }
    } catch {
      // fallback
    }
    return dateStr;
  };

  const getSubjectColor = (subject: string) => {
    switch (subject.toLowerCase()) {
      case 'accountancy':
        return { bg: 'bg-blue-100 text-blue-800 border-blue-200', dot: 'bg-[#3B82F6]' };
      case 'statistics':
        return { bg: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-[#FBBC05]' };
      case 'economics':
        return { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', dot: 'bg-[#34A853]' };
      case 'business studies':
      case 'b.a.':
        return { bg: 'bg-rose-100 text-rose-800 border-rose-200', dot: 'bg-[#EA4335]' };
      default:
        return { bg: 'bg-purple-100 text-purple-800 border-purple-200', dot: 'bg-purple-500' };
    }
  };

  return (
    <section id="schedule" className="py-20 bg-slate-50 border-y border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-[#3B82F6] text-xs font-semibold mb-3">
              <Calendar className="w-3.5 h-3.5" />
              <span>{badge}</span>
            </div>
            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {headline}
            </h2>
            <p className="mt-2 text-base text-slate-600">
              {subheadline}
            </p>
          </div>

          {/* Subject Filter Pills */}
          {subjects.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {subjects.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSelectedSubject(sub)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    selectedSubject === sub
                      ? 'bg-[#3B82F6] text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Empty state */}
        {currentSessions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto">
            <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <h3 className="font-heading text-lg font-bold text-slate-800">No scheduled sessions at this moment</h3>
            <p className="text-sm text-slate-500 mt-2">
              Our faculty is finalizing the upcoming week's board masterclasses. Join the free waitlist below to get notified as soon as new schedules are posted.
            </p>
            <a
              href="#enroll"
              className="inline-flex items-center gap-2 mt-5 text-sm font-bold text-[#3B82F6] hover:underline"
            >
              <span>Get notified on WhatsApp</span>
              <ChevronRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <div className="space-y-10">
            {Array.from(groupedSessions.entries()).map(([dateStr, sessionList]) => (
              <div key={dateStr} className="space-y-4">
                {/* Date header */}
                <div className="flex items-center gap-3">
                  <div className="h-6 w-1 rounded-full bg-[#3B82F6]"></div>
                  <h3 className="font-heading text-lg font-bold text-slate-800">
                    {formatDateHeader(dateStr)}
                  </h3>
                  <span className="text-xs text-slate-500 font-medium">
                    ({sessionList.length} {sessionList.length === 1 ? 'class' : 'classes'})
                  </span>
                </div>

                {/* Session cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {sessionList.map((session) => {
                    const colors = getSubjectColor(session.subject);
                    const isLive = session.status === 'Live Now';
                    const isUpcoming = session.status === 'Upcoming';
                    const isRecording = session.status === 'Recording Available';

                    return (
                      <div
                        key={session.id}
                        className={`bg-white rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between ${
                          isLive 
                            ? 'border-red-300 ring-2 ring-red-100 shadow-md' 
                            : 'border-slate-200 shadow-xs hover:shadow-md hover:border-slate-300'
                        }`}
                      >
                        <div>
                          {/* Top row: Subject badge & status */}
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md border flex items-center gap-1.5 ${colors.bg}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${colors.dot}`}></span>
                              {session.subject}
                            </span>

                            {isLive && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold border border-red-200 animate-pulse">
                                <span className="w-2 h-2 rounded-full bg-red-600"></span>
                                Live Now
                              </span>
                            )}
                            {isUpcoming && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-[#3B82F6] text-xs font-medium border border-blue-200">
                                <Clock className="w-3 h-3" />
                                Upcoming
                              </span>
                            )}
                            {isRecording && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium border border-emerald-200">
                                <Play className="w-3 h-3 fill-emerald-600" />
                                Recording Ready
                              </span>
                            )}
                          </div>

                          {/* Session Title */}
                          <h4 className="font-heading text-base font-bold text-slate-900 leading-snug mb-2 line-clamp-2">
                            {session.title}
                          </h4>

                          {/* Chapter or topic */}
                          {session.topic && (
                            <p className="text-xs text-slate-600 mb-4 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                              <span className="font-semibold text-slate-700">Topic: </span>
                              {session.topic}
                            </p>
                          )}
                        </div>

                        <div>
                          {/* Time & Faculty details */}
                          <div className="pt-3 border-t border-slate-100 space-y-2 mb-4 text-xs">
                            <div className="flex items-center gap-2 text-slate-600 font-medium">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{session.start_time} - {session.end_time} IST</span>
                            </div>

                            <div className="flex items-center gap-2 text-slate-700">
                              {session.faculty_photo ? (
                                <img
                                  src={session.faculty_photo}
                                  alt={session.faculty_name}
                                  className="w-5 h-5 rounded-full object-cover shrink-0"
                                />
                              ) : (
                                <User className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className="font-semibold">{session.faculty_name}</span>
                            </div>
                          </div>

                          {/* Action Button */}
                          {isLive && (
                            <button
                              onClick={() => onJoinLiveClass(session)}
                              className="w-full bg-[#EA4335] hover:bg-red-600 active:scale-98 text-white text-xs font-bold py-2.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-red-500/20 cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5" />
                              <span>Join Live Class Now</span>
                            </button>
                          )}

                          {isUpcoming && (
                            <button
                              onClick={() => onRemindMe(session.subject, session.title)}
                              className="w-full bg-blue-50 hover:bg-blue-100 active:scale-98 text-[#3B82F6] text-xs font-semibold py-2.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-blue-200 cursor-pointer"
                            >
                              <Bell className="w-3.5 h-3.5" />
                              <span>Remind Me on WhatsApp</span>
                            </button>
                          )}

                          {isRecording && (
                            <button
                              onClick={() => onWatchRecording(session)}
                              className="w-full bg-emerald-50 hover:bg-emerald-100 active:scale-98 text-emerald-700 text-xs font-semibold py-2.5 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 border border-emerald-200 cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-emerald-600" />
                              <span>Watch Recording</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
};
