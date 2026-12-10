import React from 'react';
import { Video, Film, BookOpen, FileCheck, ArrowRight } from 'lucide-react';
import { SiteContent } from '../types.js';

interface WhatYouGetProps {
  content?: SiteContent;
  onLearnMoreClick?: () => void;
  onViewScheduleClick?: () => void;
}

export const WhatYouGet: React.FC<WhatYouGetProps> = ({ content, onViewScheduleClick }) => {
  const badge = content?.what_badge || "Everything you need to excel in Class 12 Commerce";
  const headline = content?.what_headline || "What you get with Skill School";
  const subheadline = content?.what_subheadline || "A comprehensive, structured academic support system for Gujarat Board Class 12 Commerce — completely free.";

  const features = [
    {
      title: content?.what_card1_title || "Live Classes",
      description: content?.what_card1_desc || "Learn directly from experienced faculty in scheduled, interactive sessions designed around the Gujarat Board blueprint.",
      icon: Video,
      color: "#3B82F6",
      bgLight: "bg-blue-50",
      accentBorder: "group-hover:border-blue-400",
      benefit: content?.what_card1_benefit || "Ask doubts directly during class"
    },
    {
      title: content?.what_card2_title || "Recorded Lectures",
      description: content?.what_card2_desc || "Revisit completed classes anytime through the app. Permanent video replays with speed controls and chapter marks.",
      icon: Film,
      color: "#EA4335",
      bgLight: "bg-red-50",
      accentBorder: "group-hover:border-red-400",
      benefit: content?.what_card2_benefit || "Never miss a concept due to school hours"
    },
    {
      title: content?.what_card3_title || "Study Material",
      description: content?.what_card3_desc || "Access curated chapter notes, formula cheat sheets, and board-oriented revision guides written by experienced teachers.",
      icon: BookOpen,
      color: "#34A853",
      bgLight: "bg-green-50",
      accentBorder: "group-hover:border-green-400",
      benefit: content?.what_card3_benefit || "Concise revision before exams"
    },
    {
      title: content?.what_card4_title || "Exam Papers",
      description: content?.what_card4_desc || "Practice with available exam papers, previous years' board solutions, and model question banks with step marking schemes.",
      icon: FileCheck,
      color: "#FBBC05",
      bgLight: "bg-amber-50",
      accentBorder: "group-hover:border-amber-400",
      benefit: content?.what_card4_benefit || "Master exact GSEB marking schemes"
    }
  ];

  return (
    <section id="what-you-get" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold mb-3">
            <span>{badge}</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {headline}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            {subheadline}
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className={`group relative bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between ${item.accentBorder}`}
              >
                <div>
                  {/* Icon */}
                  <div
                    className={`w-14 h-14 rounded-xl ${item.bgLight} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="w-7 h-7" style={{ color: item.color }} />
                  </div>

                  {/* Title */}
                  <h3 className="font-heading text-xl font-bold text-slate-900 mb-3 group-hover:text-[#3B82F6] transition-colors">
                    {item.title}
                  </h3>

                  {/* Description */}
                  <p className="text-sm text-slate-600 leading-relaxed mb-6 font-normal">
                    {item.description}
                  </p>
                </div>

                {/* Bottom benefit tag */}
                <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                  <span>{item.benefit}</span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
