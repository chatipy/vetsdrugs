import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function PrivacyPolicy() {
  const navigate = useNavigate();

  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col items-center p-margin-mobile md:p-lg relative overflow-x-hidden">
      {/* Decorative Gradient Background Elements */}
      <div className="absolute inset-0 z-0 pointer-events-none fixed">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-cyan-600/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[10%] right-[0%] w-[40%] h-[40%] bg-indigo-600/10 rounded-full blur-[120px]"></div>
      </div>

      <main className="w-full max-w-[520px] flex flex-col gap-lg relative z-10 py-6">
        
        {/* Navigation / Header Bar */}
        <div className="flex items-center gap-base">
          <button 
            type="button"
            onClick={() => navigate(-1)} 
            className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-all duration-150 font-label-lg group active:scale-95 cursor-pointer bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-full hover:bg-white/10 shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px] transition-transform group-hover:-translate-x-0.5">arrow_back</span>
            <span>Back</span>
          </button>
          <h1 className="font-headline font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-350">
            Privacy Policy
          </h1>
        </div>

        <section className="bg-surface-container-lowest backdrop-blur-xl rounded-2xl p-lg shadow-sm border border-white/10 flex flex-col gap-md">
          <div className="flex flex-col gap-xs pb-3 border-b border-white/10">
            <h2 className="text-sm font-semibold text-cyan-400">VetsDrugs Mobile Application</h2>
            <p className="text-[11px] text-on-surface-variant font-medium">Last Updated: May 27, 2026</p>
          </div>

          <div className="font-body-md text-on-surface-variant/90 space-y-5 text-xs leading-relaxed">
            
            {/* Introduction */}
            <div>
              <p>
                Welcome to <strong>VetsDrugs</strong>. Your privacy is important to us. 
                This Privacy Policy explains how we protect information and respect your privacy when you use the VetsDrugs mobile application.
              </p>
              <div className="bg-cyan-500/10 border-l-4 border-cyan-400 p-md rounded-r-xl text-cyan-200 mt-md font-semibold">
                By using VetsDrugs, you agree to the practices described in this Privacy Policy.
              </div>
            </div>

            {/* About */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">info</span>
                1. About VetsDrugs
              </h3>
              <p>
                VetsDrugs is an offline-oriented veterinary medicine information and dose calculator application developed for veterinarians, veterinary students, livestock professionals, farmers, pet owners, and animal healthcare providers.
              </p>
              <p className="mt-1">
                The app provides detailed offline information about veterinary medicines available in the market, including medicine indications, dosage details, compositions, precautions, withdrawal periods, and dose calculations.
              </p>
            </div>

            {/* Information Collection */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">person_off</span>
                2. No User Data Collection
              </h3>
              <p>
                VetsDrugs is designed to protect user privacy and operates as a client-side utility.
              </p>
              <p className="mt-1 font-semibold text-white">
                We do not collect, store, upload, or transmit any personal information such as name, email address, phone number, address, or payment details.
              </p>
              <p className="mt-1">
                VetsDrugs does NOT request or access sensitive device features (such as location services, contacts, files, photos, hardware identifiers, or your camera).
              </p>
            </div>

            {/* No Advertisements */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">block</span>
                3. No Advertisements
              </h3>
              <p>
                <strong>VetsDrugs is completely ad-free.</strong> The application:
              </p>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li>Does not integrate any advertising networks or SDKs.</li>
                <li>Does not display any banners, interstitials, or video ads.</li>
                <li>Does not include tracking scripts, profiling pixels, or marketing analytics.</li>
              </ul>
            </div>

            {/* Disclaimers */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">gavel</span>
                4. Medicine & Calculator Disclaimers
              </h3>
              <p>
                VetsDrugs provides veterinary medicine information and dosage calculators for educational and informational purposes only. It does not replace professional veterinary advice, diagnosis, or treatment. 
              </p>
              <p className="mt-1">
                Users should always consult a licensed veterinarian before administering any medicine or treatment. VetsDrugs is not responsible for incorrect dosage administration or outcomes resulting from app usage.
              </p>
            </div>

            {/* Data Sharing */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">share_off</span>
                5. Data Sharing and Disclosure
              </h3>
              <p>
                Since we do not collect or store user data, <strong>we do not sell, rent, trade, or share any personal information</strong> to third parties, analytics providers, or databases.
              </p>
            </div>

            {/* Data Security */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">shield</span>
                6. Data Security
              </h3>
              <p>
                We employ standard local encryption and security practices to protect your locally stored data. Since all files remain on your physical device, the physical and software security of your mobile device is your responsibility.
              </p>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-bold text-on-surface text-[13px] mb-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-cyan-400">mail</span>
                7. Contact Us
              </h3>
              <p>
                If you have any questions, concerns, or requests regarding this Privacy Policy, please contact us:
                <br />
                <span className="font-semibold text-cyan-400 mt-1 block">support@bdvets.com</span>
              </p>
            </div>

          </div>
        </section>

        <footer className="text-center">
          <p className="font-label-sm text-outline-variant">© {new Date().getFullYear()} VetsDrugs. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
}
