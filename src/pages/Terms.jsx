import { Link } from 'react-router-dom'

export default function Terms() {
  return (
    <div className="container-x py-10 sm:py-14 max-w-3xl">
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">उपयोग की शर्तें</h1>
      <p className="mt-2 text-sm text-slate-500">अंतिम अपडेट: जनवरी 2026</p>
      <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
        <p>
          RozWork का उपयोग करके आप निम्नलिखित शर्तों को मानते हैं। कृपया ध्यान से पढ़ें।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">सेवा का उपयोग</h2>
        <p>
          यह मंच केवल वैध और कानूनी कामों के लिए है। कोई भी अवैध, अनैतिक या धोखाधड़ी वाला
          काम पोस्ट करना मना है और ऐसे खाते तुरंत निलंबित किए जाएंगे।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">नियोक्ता की ज़िम्मेदारी</h2>
        <p>
          नियोक्ता को तय किए गए दाम समय पर देना अनिवार्य है। काम का विवरण सही और स्पष्ट होना
          चाहिए ताकि अनावश्यक विवाद ना हो।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">मज़दूर की ज़िम्मेदारी</h2>
        <p>
          मज़दूर को बताया गया काम समय पर, सही गुणवत्ता के साथ पूरा करना चाहिए। काम त्यागने
          या गलत व्यवहार पर रेटिंग प्रभावित होती है।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">भुगतान</h2>
        <p>
          भुगतान RozWork वॉलेट के ज़रिए होता है। काम सत्यापित होने के बाद ही राशि रिलीज़
          होती है। प्लेटफ़ॉर्म सेवा शुल्क लगा सकता है।
        </p>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">दायित्व</h2>
        <p>
          RozWork केवल जोड़ने का मंच है। मज़दूर और नियोक्ता के बीच काम की गुणवत्ता के लिए
          प्लेटफ़ॉर्म सीधे उत्तरदायी नहीं है, पर विवाद सुलझाने में पूरी मदद करता है।
        </p>
        <p>
          शर्तों में बदलाव की सूचना वेबसाइट पर दी जाएगी। सवालों के लिए{' '}
          <Link to="/contact" className="text-roz-blue hover:underline">संपर्क करें</Link>।
        </p>
      </div>
    </div>
  )
}
