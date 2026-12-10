import React, { useState, useEffect } from 'react';
import { Send, CheckCircle2, AlertCircle, ShieldCheck, MessageSquare, ArrowRight, Sparkles, Phone, User, Building, MapPin, BookOpen } from 'lucide-react';
import { submitLead } from '../services/api.js';

import { SiteContent } from '../types.js';

interface StudentInterestFormProps {
  content?: SiteContent;
  prefilledSubject?: string;
  prefilledTopic?: string;
}

export const StudentInterestForm: React.FC<StudentInterestFormProps> = ({
  content,
  prefilledSubject,
  prefilledTopic
}) => {
  const badge = content?.form_badge || 'Zero Tuition Fees • Gujarat Board Class 12';
  const headline = content?.form_headline || "Start learning. It's free.";
  const supporting = content?.form_supporting || 'Join Skill School to receive class updates, schedules and learning resources.';
  const consentText = content?.form_consent_text || 'I agree to receive daily Gujarat Board Class 12 Commerce class links, timetables, and free study notes on WhatsApp or phone.';
  const buttonText = content?.form_button_text || 'Join Skill School Free';
  const trustText = content?.form_trust_text || 'Your number is strictly used for class updates. No spam, ever.';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [subject, setSubject] = useState(prefilledSubject || 'All');
  const [whatsappConsent, setWhatsappConsent] = useState(false); // Do not preselect
  const [honeypot, setHoneypot] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    message: string;
    alreadyRegistered?: boolean;
    name: string;
    phone: string;
    subject: string;
  } | null>(null);

  // Update subject if prefilled changes from external trigger
  useEffect(() => {
    if (prefilledSubject) {
      setSubject(prefilledSubject);
    }
  }, [prefilledSubject]);

  // Quick pick cities in Gujarat
  const gujaratCities = ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar'];

  // Phone input helper: only allow digits, max 10
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (raw.length <= 10) {
      setPhone(raw);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Client-side validations
    const trimmedName = fullName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage('Please enter your full name (minimum 2 characters).');
      return;
    }

    if (!phone || phone.length !== 10 || !/^[6-9]\d{9}$/.test(phone)) {
      setErrorMessage('Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    if (!whatsappConsent) {
      setErrorMessage('Please check the consent box to receive class links, schedules, and study material on WhatsApp.');
      return;
    }

    setLoading(true);

    try {
      // Extract UTM and URL parameters
      const urlParams = new URLSearchParams(window.location.search);
      const utmSource = urlParams.get('utm_source') || undefined;
      const utmMedium = urlParams.get('utm_medium') || undefined;
      const utmCampaign = urlParams.get('utm_campaign') || undefined;
      const utmTerm = urlParams.get('utm_term') || undefined;
      const utmContent = urlParams.get('utm_content') || undefined;
      const landingPage = window.location.pathname + window.location.search;

      const result = await submitLead({
        full_name: trimmedName,
        phone,
        city: city.trim() || undefined,
        school_name: schoolName.trim() || undefined,
        subject,
        whatsapp_consent: whatsappConsent,
        utm_source: utmSource,
        utm_medium: utmMedium,
        utm_campaign: utmCampaign,
        utm_term: utmTerm,
        utm_content: utmContent,
        landing_page: landingPage,
        bot_trap: honeypot || undefined
      });

      setSuccessData({
        message: result.message,
        alreadyRegistered: result.alreadyRegistered,
        name: trimmedName,
        phone,
        subject
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to submit your registration right now. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSuccessData(null);
    setFullName('');
    setPhone('');
    setCity('');
    setSchoolName('');
    setWhatsappConsent(false);
  };

  return (
    <section id="enroll" className="py-20 bg-gradient-to-b from-blue-50/60 to-white relative">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Card Wrapper */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
          
          {/* Header Banner */}
          <div className="bg-[#3B82F6] px-6 sm:px-10 py-8 text-white relative overflow-hidden">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-white text-xs font-semibold mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{badge}</span>
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight">
                {headline}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-blue-100 font-normal max-w-xl">
                {supporting}
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-10">
            {successData ? (
              /* Success View */
              <div className="py-8 text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#34A853] flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="space-y-2">
                  <h3 className="font-heading text-2xl font-bold text-slate-900">
                    {successData.alreadyRegistered ? 'You are all set!' : 'Registration Successful!'}
                  </h3>
                  <p className="text-slate-600 text-sm max-w-md mx-auto">
                    {successData.message}
                  </p>
                </div>

                {/* Enrollment Summary Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 max-w-md mx-auto text-left text-xs space-y-2 text-slate-700">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Student:</span>
                    <span className="font-semibold text-slate-900">{successData.name}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">WhatsApp:</span>
                    <span className="font-semibold text-slate-900">+91 {successData.phone}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Subject Focus:</span>
                    <span className="font-semibold text-slate-900">{successData.subject}</span>
                  </div>
                </div>

                {/* Action button */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
                  <a
                    href="https://chat.whatsapp.com/skill-school-commerce-12"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto bg-[#34A853] hover:bg-emerald-600 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Join Student WhatsApp Community</span>
                  </a>

                  <button
                    onClick={handleReset}
                    className="w-full sm:w-auto text-xs text-slate-500 hover:text-slate-800 py-3 px-4 border border-slate-200 rounded-xl hover:bg-slate-50"
                  >
                    Register another student
                  </button>
                </div>
              </div>
            ) : (
              /* Registration Form */
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* Honeypot field (hidden from real users) */}
                <input
                  type="text"
                  name="bot_trap"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                {/* Error Banner */}
                {errorMessage && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>{errorMessage}</div>
                  </div>
                )}

                {prefilledTopic && (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[#3B82F6] text-xs flex items-center gap-2">
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Selected reminder for class: <strong>{prefilledTopic}</strong></span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <User className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Aarav Patel"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B82F6] focus:border-transparent transition-all placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  {/* WhatsApp/Mobile Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      WhatsApp / Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative flex">
                      <span className="inline-flex items-center px-3.5 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-slate-600 text-sm font-semibold">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        placeholder="9876543210"
                        value={phone}
                        onChange={handlePhoneChange}
                        className="w-full px-4 py-3 rounded-r-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B82F6] focus:border-transparent transition-all placeholder:text-slate-400 font-medium"
                      />
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      10 digits. We will send daily live links directly here.
                    </span>
                  </div>

                  {/* City */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      City <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. Ahmedabad, Surat"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B82F6] focus:border-transparent transition-all placeholder:text-slate-400"
                      />
                    </div>
                    {/* Quick city select pills */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {gujaratCities.slice(0, 5).map((c) => (
                        <button
                          type="button"
                          key={c}
                          onClick={() => setCity(c)}
                          className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                            city.toLowerCase() === c.toLowerCase()
                              ? 'bg-blue-100 text-[#3B82F6] border-blue-300 font-semibold'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* School Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1.5">
                      School Name <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Building className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. Diwan Ballubhai, CN Vidyalaya"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-hidden focus:ring-2 focus:ring-[#3B82F6] focus:border-transparent transition-all placeholder:text-slate-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Most Needed Subject */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    Most-Needed Subject <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {[
                      { id: 'All', label: 'All Subjects' },
                      { id: 'Accountancy', label: 'Accountancy' },
                      { id: 'Economics', label: 'Economics' },
                      { id: 'Statistics', label: 'Statistics' },
                      { id: 'Business Studies', label: 'Business Studies' },
                      { id: 'English', label: 'English' }
                    ].map((sub) => (
                      <button
                        type="button"
                        key={sub.id}
                        onClick={() => setSubject(sub.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer ${
                          subject === sub.id
                            ? 'bg-[#3B82F6] text-white border-[#3B82F6] shadow-xs font-bold'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Consent Checkbox (Not preselected) */}
                <div className="pt-2">
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={whatsappConsent}
                      onChange={(e) => setWhatsappConsent(e.target.checked)}
                      className="mt-1 w-4 h-4 rounded text-[#3B82F6] border-slate-300 focus:ring-blue-400 cursor-pointer"
                    />
                    <span className="text-xs text-slate-600 leading-relaxed select-none group-hover:text-slate-800">
                      {consentText}
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#3B82F6] hover:bg-blue-600 active:scale-99 disabled:opacity-60 text-white font-bold text-base py-4 rounded-xl shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>{buttonText}</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>

                {/* Trust Footer */}
                <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 text-center">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#34A853]" />
                  <span>{trustText}</span>
                </div>

              </form>
            )}
          </div>

        </div>

      </div>
    </section>
  );
};
