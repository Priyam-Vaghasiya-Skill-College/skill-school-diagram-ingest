import React from 'react';
import { Play, Sparkles, CheckCircle2, Users, Video, BookMarked, ArrowRight, ShieldCheck, Flame } from 'lucide-react';
import { SiteContent } from '../types.js';

interface HeroSectionProps {
  content: SiteContent;
  language: string;
  onJoinClick: () => void;
  onScheduleClick: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  content,
  language,
  onJoinClick,
  onScheduleClick
}) => {
  const badge = content.hero_badge || "Gujarat Board Class 12 Commerce • Batch 2026";
  const headline = content.hero_headline || "Your Class 12. Now with great teachers.";
  const supporting = content.hero_supporting || "Learn from experienced faculty through free live classes, recorded lectures, study material and exam resources.";
  const primaryCta = content.hero_primary_cta || "Join Skill School Free";
  const secondaryCta = content.hero_secondary_cta || "Explore Class Schedule";
  const check1 = content.hero_check_1 || "100% Free — No hidden tuition fees";
  const check2 = content.hero_check_2 || "GSEB Commerce Board curriculum";
  const check3 = content.hero_check_3 || "Daily live sessions + permanent replays";
  const check4 = content.hero_check_4 || "Solved papers, formulas & chapter notes";
  const trust1 = content.hero_trust_badge_1 || "Verified Faculty";
  const trust2 = content.hero_trust_badge_2 || "Accountancy • Stats • Eco • B.A.";

  const classroomTitle = content.hero_classroom_title || "GSEB Accounts: Partnership Final Accounts";
  const classroomAttendees = content.hero_classroom_attendees || "1,420 Watching";
  const classroomImage = content.hero_classroom_image || "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&q=80&w=800";
  const teacherName = content.hero_teacher_name || "CA Darshan Shah";
  const teacherTag = content.hero_teacher_tag || "Faculty";
  const teacherImage = content.hero_teacher_image || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200";
  const teacherQuote = content.hero_teacher_quote || "Remember, unrecorded credit purchases affect both Purchases and Creditors...";
  const chatUser1 = content.hero_chat_user1 || "Bhavik (Surat)";
  const chatComment1 = content.hero_chat_comment1 || "Sir this hidden adjustment logic is so clear now! Thank you.";
  const chatUser2 = content.hero_chat_user2 || "Priya (Ahmedabad)";
  const chatComment2 = content.hero_chat_comment2 || "Are these notes available in Gujarati & English medium?";
  const chatReply = content.hero_chat_reply || "Yes Priya, download complete PDF notes immediately after class!";
  const zeroCostTitle = content.hero_zero_cost_title || "Zero Cost To You";
  const zeroCostSubtitle = content.hero_zero_cost_subtitle || "Sponsored by Skill.College ecosystem";
  const headlinePrimary = content.hero_headline_primary?.trim();
  const headlineAccent = content.hero_headline_accent?.trim();
  const headlineParts = headlinePrimary || headlineAccent
    ? [headline, headlinePrimary || '', headlineAccent || '']
    : language === 'en'
      ? (headline.includes('.') ? [headline, headline.split('.')[0] + '.', headline.split('.').slice(1).join('.').trim()] : null)
      : headline.match(/^([\s\S]*?[.!?।॥]|\n)\s*([\s\S]+)$/u);

  return (
    <section className="relative overflow-hidden pt-8 pb-16 md:pt-14 md:pb-24 bg-gradient-to-b from-blue-50/50 via-white to-white">
      {/* Background soft subtle blurs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 pointer-events-none -z-10">
        <div className="absolute top-10 left-10 w-72 h-72 bg-blue-200/40 rounded-full blur-3xl"></div>
        <div className="absolute top-20 right-10 w-80 h-80 bg-amber-100/40 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Core Message & Value Props */}
          <div className="lg:col-span-7 flex flex-col text-left">
            {/* Target Audience Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-100/80 border border-blue-200/80 text-[#3B82F6] text-xs sm:text-sm font-semibold mb-6 w-fit shadow-xs">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#3B82F6]"></span>
              </span>
              <span>{badge}</span>
            </div>

            {/* Headline */}
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-[1.12] mb-6">
              {headlineParts ? (
                <>
                  {headlineParts[1]}{' '}
                  {headlineParts[2] && (
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3B82F6] to-blue-700">
                      {headlineParts[2]}
                    </span>
                  )}
                </>
              ) : (
                headline
              )}
            </h1>

            {/* Supporting Copy */}
            <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mb-8 font-normal">
              {supporting}
            </p>

            {/* Value checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-9 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#34A853] shrink-0" />
                <span className="font-medium">{check1}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#34A853] shrink-0" />
                <span className="font-medium">{check2}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#34A853] shrink-0" />
                <span className="font-medium">{check3}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#34A853] shrink-0" />
                <span className="font-medium">{check4}</span>
              </div>
            </div>

            {/* Call to Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                onClick={onJoinClick}
                className="bg-[#3B82F6] hover:bg-blue-600 active:scale-98 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-lg shadow-blue-500/30 transition-all flex items-center justify-center gap-2.5 group cursor-pointer"
              >
                <span>{primaryCta}</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onScheduleClick}
                className="bg-white hover:bg-slate-50 active:scale-98 text-slate-800 font-semibold text-base px-6 py-3.5 rounded-xl border border-slate-200 hover:border-slate-300 shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{secondaryCta}</span>
              </button>
            </div>

            {/* Trust Footer line */}
            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#3B82F6]" />
                <span>{trust1}</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{trust2}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Live Class Mockup */}
          <div className="lg:col-span-5 relative">
            {/* The Live Classroom Card */}
            <div className="bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden text-white transition-all transform hover:-translate-y-1">
              
              {/* Classroom header bar */}
              <div className="bg-slate-800/90 px-4 py-3 flex items-center justify-between border-b border-slate-700/60">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#EA4335]"></span>
                  <span className="w-3 h-3 rounded-full bg-[#FBBC05]"></span>
                  <span className="w-3 h-3 rounded-full bg-[#34A853]"></span>
                  <span className="text-xs font-mono text-slate-400 ml-2">SkillSchool Live Room #12C</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#EA4335]/20 text-[#EA4335] border border-[#EA4335]/30 px-2.5 py-0.5 rounded-full text-xs font-bold animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#EA4335]"></span>
                  <span>LIVE</span>
                </div>
              </div>

              {/* Video stream mockup */}
              <div className="relative aspect-video bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 flex flex-col justify-between p-4 overflow-hidden">
                <img
                  src={classroomImage}
                  alt={classroomTitle}
                  className="absolute inset-0 w-full h-full object-cover opacity-25"
                />
                
                {/* Top overlay pills */}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="bg-black/60 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-md font-medium border border-white/10">
                    {classroomTitle}
                  </span>
                  <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md text-emerald-400 text-xs px-2.5 py-1 rounded-md border border-white/10">
                    <Users className="w-3.5 h-3.5" />
                    <span>{classroomAttendees}</span>
                  </div>
                </div>

                {/* Center Teacher Spotlight */}
                <div className="relative z-10 my-auto flex items-center gap-4 bg-black/50 backdrop-blur-md p-3.5 rounded-xl border border-white/15 max-w-md mx-auto">
                  <img
                    src={teacherImage}
                    alt={teacherName}
                    className="w-12 h-12 rounded-full border-2 border-[#3B82F6] object-cover shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-white">{teacherName}</span>
                      <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-mono">{teacherTag}</span>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-1">
                      "{teacherQuote}"
                    </p>
                  </div>
                </div>

                {/* Bottom Stream controls */}
                <div className="relative z-10 flex items-center justify-between text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="bg-[#3B82F6] text-white px-2 py-0.5 rounded text-[11px] font-bold">HD 1080p</span>
                    <span className="text-slate-400">Class Duration: 1h 15m</span>
                  </div>
                  <button 
                    onClick={onScheduleClick}
                    className="text-[#3B82F6] hover:text-blue-300 font-semibold underline text-xs cursor-pointer"
                  >
                    View Timetable
                  </button>
                </div>
              </div>

              {/* Live interactive chat simulation */}
              <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-start gap-2">
                  <span className="font-bold text-[#FBBC05] shrink-0">{chatUser1}:</span>
                  <span className="text-slate-300">{chatComment1}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-emerald-400 shrink-0">{chatUser2}:</span>
                  <span className="text-slate-300">{chatComment2}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-bold text-[#3B82F6] shrink-0">SkillSchool TA:</span>
                  <span className="text-slate-200">{chatReply}</span>
                </div>
              </div>
            </div>

            {/* Floating badge */}
            <div className="absolute -bottom-4 -left-4 sm:left-4 bg-white text-slate-900 px-4 py-2.5 rounded-xl shadow-xl border border-slate-100 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#34A853] flex items-center justify-center font-bold">
                ✓
              </div>
              <div className="text-xs">
                <div className="font-bold text-slate-900">{zeroCostTitle}</div>
                <div className="text-slate-500">{zeroCostSubtitle}</div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
