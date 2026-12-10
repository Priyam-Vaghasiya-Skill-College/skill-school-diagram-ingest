import React from 'react';
import { X, Video, ExternalLink, Calendar, Clock, User, Download, FileText, CheckCircle2 } from 'lucide-react';
import { ClassSession } from '../types.js';

interface ClassModalProps {
  session: ClassSession | null;
  mode: 'join' | 'recording';
  onClose: () => void;
  onEnroll: () => void;
}

export const ClassModal: React.FC<ClassModalProps> = ({ session, mode, onClose, onEnroll }) => {
  if (!session) return null;

  const isLive = mode === 'join';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl relative border border-slate-100">
        
        {/* Header banner */}
        <div className={`px-6 py-5 text-white ${isLive ? 'bg-gradient-to-r from-red-600 to-rose-600' : 'bg-gradient-to-r from-emerald-600 to-teal-700'}`}>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white p-1 rounded-full hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
            <span className="text-xs font-bold uppercase tracking-wider">
              {isLive ? 'Skill School Live Classroom' : 'Lecture Recording Vault'}
            </span>
          </div>

          <h3 className="font-heading text-lg font-bold text-white leading-snug">
            {session.title}
          </h3>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs text-slate-700 space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Subject:</span>
              <span className="font-bold text-[#3B82F6]">{session.subject}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Topic:</span>
              <span className="font-medium text-slate-800">{session.topic}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Faculty:</span>
              <span className="font-medium text-slate-800">{session.faculty_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Time:</span>
              <span className="font-mono text-slate-700">{session.date} • {session.start_time} - {session.end_time}</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {isLive
              ? 'This session is currently streaming live. You can join the interactive Google Meet room directly or register below to receive future class notifications and classroom notes.'
              : 'Permanent high-definition recording available for this Class 12 Commerce topic. Study notes and solved exercise sheets are attached with the replay.'}
          </p>

          <div className="flex flex-col gap-2.5 pt-2">
            {session.action_url ? (
              <a
                href={session.action_url}
                target="_blank"
                rel="noopener noreferrer"
                className={`w-full py-3 px-4 rounded-xl font-bold text-xs text-white text-center flex items-center justify-center gap-2 shadow-sm transition-all ${
                  isLive ? 'bg-[#EA4335] hover:bg-red-600' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <span>{isLive ? 'Launch Live Stream Now' : 'Watch Recording on App'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                onClick={() => { onClose(); onEnroll(); }}
                className="w-full py-3 px-4 rounded-xl font-bold text-xs text-white bg-[#3B82F6] hover:bg-blue-600 flex items-center justify-center gap-2"
              >
                <span>Register Free to Get Access Link</span>
              </button>
            )}

            <button
              onClick={() => { onClose(); onEnroll(); }}
              className="w-full py-2.5 text-xs text-slate-600 hover:text-slate-900 border border-slate-200 rounded-xl hover:bg-slate-50 font-medium"
            >
              Get Daily WhatsApp Class Timetable
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
