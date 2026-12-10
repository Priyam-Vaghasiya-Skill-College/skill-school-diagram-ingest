import React, { useState } from 'react';
import { BookOpen, FileSpreadsheet, FileCheck, Library, Download, ExternalLink, X, CheckCircle, Sparkles } from 'lucide-react';

import { SiteContent } from '../types.js';

interface LearningResourcesProps {
  content?: SiteContent;
  onRegisterToDownload: (resourceName: string) => void;
}

export const LearningResourcesSection: React.FC<LearningResourcesProps> = ({ content, onRegisterToDownload }) => {
  const [activeModal, setActiveModal] = useState<string | null>(null);

  const badge = content?.resources_badge || 'Curated Academic Vault';
  const headline = content?.resources_headline || 'Class 12 Commerce Learning Resources';
  const subheadline = content?.resources_subheadline || 'Hand-crafted notes, formula sheets, and solved Gujarat Board papers available to all enrolled students at zero cost.';

  const resources = [
    {
      id: 'notes',
      title: content?.res_card1_title || 'Board Study Notes',
      tag: content?.res_card1_tag || 'Handwritten & Typed',
      description: content?.res_card1_desc || 'Chapter-by-chapter summaries covering key definitions, distinguishing features, and important illustrations for Accounts, Economics, and B.A.',
      icon: BookOpen,
      color: '#3B82F6',
      bg: 'bg-blue-50',
      badge: content?.res_card1_badge || 'GSEB 2026 Aligned',
      items: [
        'Accountancy: Partnership Deed rules in absence of agreement',
        'Economics: RBI Monetary Tools table & inflation control diagrams',
        'Business Studies: Fayol 14 principles summary with examples'
      ]
    },
    {
      id: 'material',
      title: content?.res_card2_title || 'Formulas & Study Material',
      tag: content?.res_card2_tag || 'Quick Revision Cheatsheets',
      description: content?.res_card2_desc || 'Comprehensive formula banks for Statistics (Index numbers, correlation, regression) and Accountancy adjustment checklists.',
      icon: FileSpreadsheet,
      color: '#34A853',
      bg: 'bg-green-50',
      badge: content?.res_card2_badge || '5-Minute Revision',
      items: [
        'Statistics: Complete formula book for Laspeyres, Paasche, Fisher',
        'Accountancy: 20 most frequent adjustment entries in Balance Sheet',
        'Key terms glossary in Gujarati & English medium terminology'
      ]
    },
    {
      id: 'papers',
      title: content?.res_card3_title || 'Previous Board Exam Papers',
      tag: content?.res_card3_tag || '5 Years Solved Papers',
      description: content?.res_card3_desc || 'Official Gujarat Board March & July examination papers with official model answer keys and step-by-step mark distribution.',
      icon: FileCheck,
      color: '#EA4335',
      bg: 'bg-red-50',
      badge: content?.res_card3_badge || 'Model Solutions Included',
      items: [
        'GSEB March 2024 & 2025 Solved Commerce Papers',
        'Section A (MCQ) & Section B (One-liners) high score question banks',
        'Expert examiner tips on question paper presentation'
      ]
    },
    {
      id: 'library',
      title: content?.res_card4_title || 'Complete Lecture Library',
      tag: content?.res_card4_tag || 'Organized by Subject',
      description: content?.res_card4_desc || 'Permanent archive of all live classes categorized chapter-wise with timestamps, practice sum assignments, and classroom slides.',
      icon: Library,
      color: '#FBBC05',
      bg: 'bg-amber-50',
      badge: content?.res_card4_badge || 'Permanent Access',
      items: [
        'Over 350+ hours of structured video lessons',
        'High-resolution downloadable whiteboard slides (PDF)',
        'Speed playback support (0.75x to 2x) for optimal review'
      ]
    }
  ];

  return (
    <section id="resources" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{badge}</span>
          </div>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            {headline}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            {subheadline}
          </p>
        </div>

        {/* Resources Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {resources.map((res) => {
            const Icon = res.icon;
            return (
              <div
                key={res.id}
                className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col justify-between group hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-12 h-12 rounded-xl ${res.bg} flex items-center justify-center`}>
                      <Icon className="w-6 h-6" style={{ color: res.color }} />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {res.badge}
                    </span>
                  </div>

                  <h3 className="font-heading text-lg font-bold text-slate-900 mb-1 group-hover:text-[#3B82F6] transition-colors">
                    {res.title}
                  </h3>
                  <div className="text-xs font-semibold text-slate-500 mb-3">
                    {res.tag}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-5">
                    {res.description}
                  </p>

                  {/* Bullet points */}
                  <div className="space-y-1.5 mb-6 text-[11px] text-slate-600 border-t border-slate-100 pt-3">
                    {res.items.map((it, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{it}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => onRegisterToDownload(res.title)}
                  className="w-full bg-slate-50 hover:bg-blue-50 hover:text-[#3B82F6] text-slate-700 font-semibold text-xs py-2.5 px-3 rounded-xl border border-slate-200 hover:border-blue-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Access {res.title}</span>
                </button>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
