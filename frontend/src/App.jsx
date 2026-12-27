import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Home from './Home'
import CompanyPage from './CompanyPage'
import DriverPage from './DriverPage'
import Background from './Background'
import Footer from './Footer'
import { translations } from './translations'
import { taglines } from './taglines'

function App() {
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en')
  const t = {
    ...translations.en,
    tagline: taglines[lang] || translations.en.tagline,
    ...translations[lang],
  }

  function changeLang(newLang) {
    setLang(newLang)
    localStorage.setItem('lang', newLang)
  }

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  return (
    <div>
      <Background />
      <select
        className="language-select"
        value={lang}
        onChange={(e) => changeLang(e.target.value)}
      >
        <option value="it">Italiano</option>
        <option value="en">English</option>
        <option value="es">Español</option>
        <option value="ro">Română</option>
        <option value="sq">Shqip</option>
        <option value="de">Deutsch</option>
        <option value="fr">Français</option>
        <option value="pt">Português</option>
        <option value="id">Bahasa Indonesia</option>
        <option value="fil">Filipino</option>
        <option value="ja">日本語</option>
        <option value="ru">Русский</option>
        <option value="zh">中文</option>
        <option value="bn">বাংলা</option>
        <option value="hi">हिन्दी</option>
        <option value="ar">العربية</option>
        <option value="pa">ਪੰਜਾਬੀ</option>
      </select>
      <Routes>
        <Route path="/" element={<Home t={t} />} />
        <Route path="/company" element={<CompanyPage t={t} />} />
        <Route path="/driver" element={<DriverPage t={t} />} />
      </Routes>

      <Footer t={t} />
    </div>
  )
}

export default App
