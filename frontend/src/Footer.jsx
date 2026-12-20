function Footer({ t }) {
  return (
    <footer className="footer">
      <p>
        {t.builtBy} ·{' '}
        <a
          href="https://github.com/alighabi/trackpilot-ai"
          target="_blank"
          rel="noreferrer"
        >
          {t.sourceCode}
        </a>
      </p>
      <p>{t.demoNote}</p>
    </footer>
  )
}

export default Footer
