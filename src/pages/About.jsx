import { Link } from 'react-router-dom'
import { Users, ShieldCheck, Target, HandCoins } from 'lucide-react'

export default function About() {
  return (
    <div className="container-x py-10 sm:py-14">
      <div className="overflow-hidden rounded-3xl shadow-sm">
        <div className="relative h-64 sm:h-80">
          <img
            src="/images/about-1.jpg"
            alt="RozWork मज़दूर"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-0 w-full p-6 sm:p-10">
            <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
              RozWork के बारे में
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/85 sm:text-base">
              RozWork एक स्थानीय काम और रोज़गार मार्केटप्लेस है जो मज़दूरों और नियोक्ताओं को
              सीधा जोड़ता है। काम ढूँढना हो या काम करवाना हो — यहाँ सब आसान है।
            </p>
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
        <img
          src="/images/about-2.jpg"
          alt="भरोसे का रिश्ता"
          className="h-56 w-full rounded-2xl object-cover shadow-sm"
        />
        <div className="flex flex-col justify-center rounded-2xl bg-gradient-to-br from-orange-50 to-blue-50 p-6">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            काम और भरोसा — दोनों एक मंच पर
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            ज़मीनी स्तर के हुनरमंद मज़दूरों और इलाकाई नियोक्ताओं के बीच सीधा संबंध। कोई
            बिचौलिया नहीं, कोई भारी कमीशन नहीं — बस सही लोगों का मिलान।
          </p>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Target, title: 'हमारा लक्ष्य', text: 'हर इलाके का काम और हर हुनरमंद मज़दूर — एक मंच पर।' },
          { icon: Users, title: 'हमारे लोग', text: 'मज़दूर, नियोक्ता और समुदाय — तीनों का सम्मान और भरोसा।' },
          { icon: ShieldCheck, title: 'भरोसा', text: 'सत्यापित प्रोफ़ाइल, रेटिंग और सुरक्षित लेन-देन।' },
          { icon: HandCoins, title: 'सही दाम', text: 'आपके इलाके के हिसाब से सही और उचित मेहनताना।' },
        ].map((f) => (
          <div key={f.title} className="card p-6">
            <div className="rounded-xl bg-orange-50 p-3 text-roz-orange w-fit">
              <f.icon className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-slate-100">{f.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{f.text}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl bg-gradient-to-r from-roz-orange to-orange-500 px-6 py-10 text-center text-white">
        <h2 className="text-2xl font-extrabold">आज ही जुड़ें</h2>
        <p className="mt-1 text-sm text-orange-50">शुरुआत मुफ़्त है — कुछ ही मिनटों में।</p>
        <div className="mt-5 flex justify-center gap-3">
          <Link to="/register" className="btn bg-white text-roz-orange hover:bg-orange-50">
            निःशुल्क जुड़ें
          </Link>
          <Link to="/jobs" className="btn border border-white/40 text-white hover:bg-white/10">
            काम खोजें
          </Link>
        </div>
      </div>
    </div>
  )
}
