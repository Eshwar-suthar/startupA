import { Link } from 'react-router-dom'

export default function Privacy() {
  return (
    <div className="container-x py-10 sm:py-14 max-w-3xl">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">गोपनीयता नीति</h1>
      <p className="mt-2 text-sm text-slate-500">अंतिम अपडेट: जनवरी 2026</p>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
        <p>
          RozWork आपकी गोपनीयता को बहुत महत्व देता है। यह नीति बताती है कि हम आपकी जानकारी
          कैसे इकट्ठा करते हैं, उपयोग करते हैं और सुरक्षित रखते हैं।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">हम क्या इकट्ठा करते हैं</h2>
        <p>
          नाम, मोबाइल नंबर, ईमेल, शहर, कौशल, अनुभव और लेन-देन की जानकारी। ये जानकारी हमारे
          मार्केटप्लेस को बेहतर और भरोसेमंद बनाने के लिए ज़रूरी है।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">हम कैसे उपयोग करते हैं</h2>
        <p>
          हम आपकी जानकारी का उपयोग काम से जोड़ने, भुगतान करने, सूचनाएं भेजने और हमारी सेवाएं
          सुधारने के लिए करते हैं। हम आपकी सहमति के बिना कभी आपका डेटा बेचते नहीं।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">डेटा सुरक्षा</h2>
        <p>
          आपका डेटा एन्क्रिप्टेड और सुरक्षित सर्वरों पर रखा जाता है। केवल अधिकृत कर्मचारी ही
          इस तक पहुंच सकते हैं। मोबाइल नंबर सत्यापन से बदलती सुरक्षा बनी रहती है।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">आपके अधिकार</h2>
        <p>
          आप अपनी प्रोफ़ाइल किसी भी समय /profile पेज पर संपादित कर सकते हैं, या हमसे अपना
          डेटा हटाने का अनुरोध कर सकते हैं।
        </p>
        <p>
          किसी भी सवाल के लिए <Link to="/contact" className="text-roz-blue hover:underline">संपर्क करें</Link>।
        </p>
      </div>
    </div>
  )
}
