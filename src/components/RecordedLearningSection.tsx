import React from 'react';
import { Video, CloudUpload, PlayCircle, FastForward, CheckCircle2, ArrowRight } from 'lucide-react';
import { SiteContent } from '../types.js';

interface RecordedLearningProps {
  content: SiteContent;
  onJoinClick: () => void;
}

export const RecordedLearningSection: React.FC<RecordedLearningProps> = ({ content, onJoinClick }) => {
  const badge = content.recorded_badge || "Permanent Recorded Archive";
  const headline = content.recorded_headline || "Missed the class? You didn't miss the learning.";
  const supporting = content.recorded_supporting || "Every single live lecture is recorded and archived inside the Skill School app. Whether you had school, tuition, or missed a class, your lessons are permanently available at 1x, 1.25x or 1.5x speed with chapter markers.";

  const step1Title = content.recorded_step1_title || "Live Class";
  const step1Desc = content.recorded_step1_desc || "Attend the daily live session with Gujarat Board faculty. Interact and resolve doubts on the spot.";
  const step2Title = content.recorded_step2_title || "Auto Recording";
  const step2Desc = content.recorded_step2_desc || "Class automatically processes in high definition with chapter timestamps and board notes attached.";
  const step3Title = content.recorded_step3_title || "Revise Anytime";
  const step3Desc = content.recorded_step3_desc || "Watch at your own pace before preliminary or board exams at 1.25x or 1.5x speed. Access never expires.";

  const bannerTitle = content.recorded_banner_title || "Ready to access the complete Class 12 Commerce video library?";
  const bannerDesc = content.recorded_banner_desc || "Accountancy, Statistics, Economics, and B.A. — all organized by GSEB chapters.";
  const bannerCta = content.recorded_banner_cta || "Get Free Access";

  return (
    <section className="py-20 bg-gradient-to-b from-white to-blue-50/40 border-t border-slate-200/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-[#EA4335] text-xs font-semibold mb-3 border border-red-200">
            <PlayCircle className="w-3.5 h-3.5" />
            <span>{badge}</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {headline}
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
            {supporting}
          </p>
        </div>

        {/* Visual 3-step Journey */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative mb-14">
          
          {/* Step 1 */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-xs relative flex flex-col items-center text-center group hover:border-blue-300 transition-all">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#3B82F6] flex items-center justify-center font-bold text-xl mb-5 shadow-xs group-hover:scale-105 transition-transform">
              <Video className="w-8 h-8" />
            </div>
            <span className="text-xs font-bold text-blue-600 tracking-wider uppercase mb-1">Step 1</span>
            <h3 className="font-heading text-xl font-bold text-slate-900 mb-2">{step1Title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {step1Desc}
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-xs relative flex flex-col items-center text-center group hover:border-amber-300 transition-all">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-[#FBBC05] flex items-center justify-center font-bold text-xl mb-5 shadow-xs group-hover:scale-105 transition-transform">
              <CloudUpload className="w-8 h-8 text-amber-500" />
            </div>
            <span className="text-xs font-bold text-amber-600 tracking-wider uppercase mb-1">Step 2</span>
            <h3 className="font-heading text-xl font-bold text-slate-900 mb-2">{step2Title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {step2Desc}
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white rounded-2xl p-7 border border-slate-200 shadow-xs relative flex flex-col items-center text-center group hover:border-emerald-300 transition-all">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#34A853] flex items-center justify-center font-bold text-xl mb-5 shadow-xs group-hover:scale-105 transition-transform">
              <FastForward className="w-8 h-8" />
            </div>
            <span className="text-xs font-bold text-emerald-600 tracking-wider uppercase mb-1">Step 3</span>
            <h3 className="font-heading text-xl font-bold text-slate-900 mb-2">{step3Title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {step3Desc}
            </p>
          </div>

        </div>

        {/* Value card banner */}
        <div className="bg-[#1E293B] rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-1.5 text-center md:text-left">
            <div className="font-heading text-xl sm:text-2xl font-bold">
              {bannerTitle}
            </div>
            <div className="text-slate-300 text-sm">
              {bannerDesc}
            </div>
          </div>
          <button
            onClick={onJoinClick}
            className="bg-[#3B82F6] hover:bg-blue-600 active:scale-98 text-white font-bold text-sm px-6 py-3.5 rounded-xl shadow-md transition-all shrink-0 flex items-center gap-2 cursor-pointer"
          >
            <span>{bannerCta}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </section>
  );
};
