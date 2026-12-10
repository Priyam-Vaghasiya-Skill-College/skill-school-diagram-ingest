import React from 'react';
import { Award, BookOpen, GraduationCap, Sparkles } from 'lucide-react';
import { Faculty, SiteContent } from '../types.js';

interface FacultySectionProps {
  facultyList: Faculty[];
  content?: SiteContent;
  onSelectFaculty?: (faculty: Faculty) => void;
}

export const FacultySection: React.FC<FacultySectionProps> = ({ facultyList, content }) => {
  if (!facultyList || facultyList.length === 0) {
    return null;
  }

  const badge = content?.faculty_badge || 'Experienced Gujarat Board Educators';
  const headline = content?.faculty_headline || "Learn from Gujarat's finest teachers";
  const subheadline = content?.faculty_subheadline || 'Educators with over a decade of experience preparing students for GSEB Class 12 Commerce board examinations.';

  return (
    <section id="faculty" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-3 border border-emerald-200">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>{badge}</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {headline}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            {subheadline}
          </p>
        </div>

        {/* Faculty Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {facultyList.map((faculty) => (
            <div
              key={faculty.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group hover:-translate-y-1"
            >
              {/* Photo */}
              <div className="relative aspect-square w-full bg-slate-100 overflow-hidden">
                {faculty.photo_url ? (
                  <img
                    src={faculty.photo_url}
                    alt={faculty.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-50 text-[#3B82F6] font-heading font-black text-4xl">
                    {faculty.name.charAt(0)}
                  </div>
                )}
                {/* Subject tag overlay */}
                <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm text-slate-900 text-xs font-bold px-3 py-1 rounded-lg shadow-sm border border-slate-200/60">
                  {faculty.subject}
                </div>
              </div>

              {/* Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-heading text-lg font-bold text-slate-900 group-hover:text-[#3B82F6] transition-colors">
                    {faculty.name}
                  </h3>

                  {/* Experience */}
                  {faculty.experience && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600 mt-1 mb-3">
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span>{faculty.experience}</span>
                    </div>
                  )}

                  {/* Intro */}
                  {faculty.intro && (
                    <p className="text-xs text-slate-600 leading-relaxed font-normal">
                      {faculty.intro}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Class 12 Commerce</span>
                  <span className="text-[#34A853] font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#34A853]"></span>
                    Live Teaching
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
