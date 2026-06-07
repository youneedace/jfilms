import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Info } from 'lucide-react';

function DMCAPage() {
  return (
    <div className="min-h-screen bg-[#050505] text-white py-16 px-4 font-sans relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-yellow-400/5 rounded-full filter blur-[120px] pointer-events-none"></div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Back Link */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-gray-500 hover:text-white transition-colors duration-200 mb-8 font-black uppercase tracking-wider text-[10px]"
        >
          <ArrowLeft size={12} /> Back to Portal
        </Link>

        {/* DMCA Info Container */}
        <div className="bg-[#121212]/95 border border-white/5 rounded-3xl p-8 md:p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute -right-24 -bottom-24 w-48 h-48 bg-yellow-400/5 rounded-full filter blur-3xl pointer-events-none"></div>

          {/* Header */}
          <div className="text-center mb-10 pb-8 border-b border-white/5">
            <div className="inline-flex items-center justify-center bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 font-bold px-6 py-2 rounded-xl text-[10px] uppercase tracking-widest mb-4 select-none">
              DMCA Info
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight">
              Designated Copyright Agent Notification
            </h1>
          </div>

          {/* Intro Text */}
          <p className="text-gray-300 text-sm md:text-base leading-relaxed font-medium mb-8">
            If you are a copyright owner or an agent thereof, and you believe that any content hosted on our website JFilms (<span className="text-white font-semibold">jfilms.net</span>) infringes your copyrights, then you may submit a notification pursuant to the Digital Millennium Copyright Act (DMCA) by providing JFilms's Designated Copyright Agent with the following information in writing (please consult your legal counsel or see <span className="text-white font-semibold">17 U.S.C. Section 512(c)(3)</span> to confirm these requirements):
          </p>

          {/* Requirements List */}
          <div className="space-y-4 mb-10 text-sm md:text-base leading-relaxed font-medium text-left">
            <ol className="list-decimal list-inside space-y-4 text-gray-300">
              <li className="pl-2">
                <span className="text-gray-400">A physical or electronic signature of a person authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">Identification of the copyrighted work claimed to have been infringed, or, if multiple copyrighted works on the JFilms website are covered by a single notification, a representative list of such works at that website.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">Identification of the material that is claimed to be infringing or to be the subject of infringing activity and that is to be removed or access to which is to be disabled, and information reasonably sufficient to permit JFilms to locate the material. <strong className="text-white">Providing URLs in the body of an email is the only way to locate those files.</strong> URLs have to be to a direct URL and not to an info/search page. URLs in every DMCA notice have to be no more than 10.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">Information reasonably sufficient to permit JFilms to contact the complaining party, such as an address, telephone number, contact name and an electronic mail address at which the complaining party may be contacted.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">A statement that the complaining party has a good faith belief that use of the material in the manner complained of is not authorized by the copyright owner, its agent, or the law.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">A statement that the information in the notification is accurate, and under penalty of perjury, that the complaining party is authorized to act on behalf of the owner of an exclusive right that is allegedly infringed.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">A scanned physical document that proves you are or you are representing the copyright owner.</span>
              </li>
              <li className="pl-2">
                <span className="text-gray-400">A valid email address <code className="bg-white/5 px-2 py-0.5 rounded text-white text-xs font-mono">username@copyrightcompany</code> will help you to prove you're representing or you're the legitimate copyright owner.</span>
              </li>
              <li className="pl-2 text-yellow-400 font-semibold">
                We will not process requests from free mailboxes (Gmail, Hotmail, Yahoo, AOL, MailRu, Protonmail etc).
              </li>
              <li className="pl-2">
                <span className="text-gray-400">All received emails have to be in plain/text. Our automatic system is not capable of understanding anything else.</span>
              </li>
              <li className="pl-2 text-cyan-400 font-semibold">
                All emails should be sent to <code className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 px-2 py-0.5 rounded text-xs font-mono">dmca AT jfilms.net</code> or else they won't be processed. Our system is automated and working only on this e-mail. For example: emailing our ISP, CDN or our support AT jfilms.net email address means that your notification will not be processed.
              </li>
              <li className="pl-2">
                <span className="text-gray-400">Personal or attorneys notices won't be processed. They have to come from the company that believes it holds the copyright or the agent thereof.</span>
              </li>
              <li className="pl-2 text-white font-bold">
                Respect our work and we'll respect yours. Threats won't do you any good.
              </li>
            </ol>
          </div>

          {/* Legal Disclaimers */}
          <div className="border-t border-white/5 pt-6 space-y-4 text-xs md:text-sm text-gray-500 font-semibold text-left">
            <p className="flex gap-2">
              <ShieldAlert className="text-yellow-500/70 flex-shrink-0 mt-0.5" size={16} />
              <span>Please note that under Section 512(f) of the DMCA, any person who knowingly materially misrepresents that material or activity is infringing may be subject to liability.</span>
            </p>
            <p className="flex gap-2">
              <Info className="text-cyan-500/70 flex-shrink-0 mt-0.5" size={16} />
              <span>If you are writing from a country within the European Union, please send us an European Intellectual Property Rights Enforcement Directive request.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DMCAPage;
