import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Mail, Phone, MapPin, ExternalLink, X, Heart } from 'lucide-react';
import { SiteContent } from '../types.js';

interface FooterProps {
  content: SiteContent;
  onJoinClick: () => void;
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ content, onJoinClick, onOpenAdmin }) => {
  const [modalType, setModalType] = useState<'privacy' | 'terms' | null>(null);

  const contactEmail = content.contact_email || 'support@skillschool.in';
  const contactPhone = content.contact_phone || '+91 79 4912 3400';
  const contactAddress = content.contact_address || 'Ahmedabad, Gujarat, India';

  const finalBadge = content.final_cta_badge || 'Free GSEB Class 12 Commerce Learning';
  const finalHeadline = content.final_cta_headline || 'Your learning journey starts here.';
  const finalSupporting = content.final_cta_supporting || 'Get instant access to live lectures, board-scoring notes, and expert guidance — zero fee, zero barriers.';
  const finalButton = content.final_cta_button || 'Join Skill School Free';

  const brandName = content.brand_name || 'SkillSchool';
  const footerBrandDesc = content.footer_brand_desc || 'A non-profit learning initiative by Skill.College dedicated to providing free, high-caliber live education and board exam resources to every Gujarat Board Class 12 Commerce student.';
  const footerTagline = content.footer_tagline || 'Great education. Free for every student.';
  const footerCopyright = content.footer_copyright || `© ${new Date().getFullYear()} Skill School. Part of the Skill.College network.`;

  return (
    <>
      {/* Pre-Footer Final CTA Banner */}
      <section className="bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-slate-950 text-white py-16 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[#3B82F6] text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#3B82F6] animate-pulse"></span>
            <span>{finalBadge}</span>
          </div>

          <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white max-w-2xl mx-auto leading-tight">
            {finalHeadline}
          </h2>

          <p className="text-slate-300 text-base sm:text-lg max-w-xl mx-auto">
            {finalSupporting}
          </p>

          <div className="pt-2">
            <button
              onClick={onJoinClick}
              className="bg-[#3B82F6] hover:bg-blue-600 active:scale-98 text-white font-bold text-base px-8 py-4 rounded-xl shadow-xl shadow-blue-500/30 transition-all inline-flex items-center gap-2.5 cursor-pointer"
            >
              <span>{finalButton}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Footer */}
      <footer className="bg-white border-t border-slate-200 text-slate-600 text-xs sm:text-sm pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-100">
            {/* Col 1: Brand Info */}
            <div className="md:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/skillschool-logo.svg"
                  alt={brandName}
                  className="w-40 h-auto max-h-12 object-contain"
                />
              </div>

              <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                {footerBrandDesc}
              </p>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#34A853]" />
                <span>{footerTagline}</span>
              </div>
            </div>

            {/* Col 2: Academic Program */}
            <div>
              <div className="font-heading font-bold text-slate-900 text-xs uppercase tracking-wider mb-3">
                Class 12 Commerce
              </div>
              <ul className="space-y-2 text-xs text-slate-500">
                <li><a href="#schedule" className="hover:text-[#3B82F6]">Elements of Accounts</a></li>
                <li><a href="#schedule" className="hover:text-[#3B82F6]">Statistics</a></li>
                <li><a href="#schedule" className="hover:text-[#3B82F6]">Economics</a></li>
                <li><a href="#schedule" className="hover:text-[#3B82F6]">Business Studies (B.A.)</a></li>
                <li><a href="#resources" className="hover:text-[#3B82F6]">Board Exam Question Papers</a></li>
              </ul>
            </div>

            {/* Col 3: Contact & Links */}
            <div>
              <div className="font-heading font-bold text-slate-900 text-xs uppercase tracking-wider mb-3">
                Contact & Support
              </div>
              <ul className="space-y-2 text-xs text-slate-500">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{contactEmail}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{contactPhone}</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{contactAddress}</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              {footerCopyright}
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setModalType('privacy')}
                className="hover:text-slate-600 underline cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                onClick={() => setModalType('terms')}
                className="hover:text-slate-600 underline cursor-pointer"
              >
                Terms of Use
              </button>
              <button
                onClick={onOpenAdmin}
                className="text-[#3B82F6] hover:underline font-medium cursor-pointer"
              >
                Admin Area
              </button>
            </div>
          </div>

        </div>
      </footer>

      {/* Privacy Policy / Terms Modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl relative">
            <button
              onClick={() => setModalType(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            {modalType === 'privacy' ? (
              <div className="space-y-4 text-xs text-slate-600">
                <h3 className="font-heading text-lg font-bold text-slate-900">Skill School Privacy Policy</h3>
                <p>
                  At Skill School (an initiative under Skill.College), we are committed to safeguarding the privacy of our students. We only collect the student's name, WhatsApp/mobile number, city, and school for the purpose of communicating live lecture schedules, class reminders, and educational study materials.
                </p>
                <h4 className="font-bold text-slate-800">Data Protection</h4>
                <p>
                  We never sell, rent, or trade your contact information to third-party commercial marketing agencies. Your phone number is strictly utilized to send educational alerts on WhatsApp or SMS.
                </p>
                <h4 className="font-bold text-slate-800">Consent & Opt-out</h4>
                <p>
                  You may opt out of receiving messages at any point simply by replying "STOP" on our official WhatsApp notification channel.
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-xs text-slate-600">
                <h3 className="font-heading text-lg font-bold text-slate-900">Skill School Terms of Use</h3>
                <p>
                  Skill School provides free educational resources and live instruction to Gujarat Board Class 12 Commerce students.
                </p>
                <h4 className="font-bold text-slate-800">Free Access</h4>
                <p>
                  All live classes, lecture recordings, and study notes distributed through Skill School are provided free of tuition charge.
                </p>
                <h4 className="font-bold text-slate-800">Intellectual Property</h4>
                <p>
                  Course materials, summaries, and lecture videos are created by our faculty for personal revision by students and may not be reproduced for commercial sale.
                </p>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setModalType(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
