import React from 'react';
import { ExternalLink, Compass } from 'lucide-react';
import { SiteContent } from '../types.js';

interface EcosystemBridgeProps {
  content: SiteContent;
}

export const EcosystemBridge: React.FC<EcosystemBridgeProps> = ({ content }) => {
  const badge = content.bridge_badge || "The Bigger Picture";
  const headline = content.bridge_headline || "Learning doesn't stop at Class 12.";
  const copy = content.bridge_copy || "Skill School helps you prepare for today. Skill.College helps you prepare for what's next through skills, experience and industry-connected higher education.";
  const linkUrl = content.bridge_link_url || "https://skill.college";
  const linkText = content.bridge_link_text || "Learn More about Skill.College";

  return (
    <section className="py-16 bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#3B82F6] text-xs font-semibold mb-3 border border-blue-200">
          <Compass className="w-3.5 h-3.5" />
          <span>{badge}</span>
        </div>

        <h3 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
          {headline}
        </h3>

        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed mb-6">
          {copy}
        </p>

        <a
          href={linkUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#3B82F6] hover:text-blue-700 bg-white hover:bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 shadow-2xs transition-colors"
        >
          <span>{linkText}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

      </div>
    </section>
  );
};
