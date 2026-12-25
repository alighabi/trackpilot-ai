function Footer({ t }) {
  return (
    <footer className="footer">
      <p>
        {t.footerText}{' '}
        <a
          href="https://github.com/alighabi/trackpilot-ai"
          target="_blank"
          rel="noreferrer"
        >
          {t.sourceCode}
        </a>
      </p>
    </footer>
  )
}

export default Footer
