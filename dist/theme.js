(() => {
  const root = document.documentElement
  const themeKey = 'volna-theme'
  const entranceKey = 'volna-entered'
  const home = root.dataset.page === 'home'
  const oldLinks = { '#catalog': './catalog.html', '#studio': './studio.html', '#custom': './custom.html' }
  const previousDestination = Object.hasOwn(oldLinks, location.hash) && oldLinks[location.hash]
  if (home && previousDestination) location.replace(previousDestination)

  let saved
  let entered = false
  try { saved = localStorage.getItem(themeKey) } catch {}
  try {
    entered = sessionStorage.getItem(entranceKey) === '1'
    if (!home) sessionStorage.setItem(entranceKey, '1')
  } catch {}
  if (home && !entered && !location.hash) root.classList.add('has-entrance')

  const system = matchMedia('(prefers-color-scheme: dark)')

  function applyTheme() {
    const dark = saved === 'dark' || (saved !== 'light' && system.matches)
    root.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#171815' : '#f9f8f4'
    document.getElementById('theme-toggle')?.setAttribute('aria-pressed', String(dark))
  }

  applyTheme()
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme()
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('theme-ready')))
    document.getElementById('theme-toggle').addEventListener('click', () => {
      root.classList.add('theme-ready')
      saved = root.dataset.theme === 'dark' ? 'light' : 'dark'
      try { localStorage.setItem(themeKey, saved) } catch {}
      applyTheme()
    })
  })
  system.addEventListener('change', applyTheme)
  window.addEventListener('storage', event => {
    if (event.key === themeKey || event.key === null) {
      try { saved = localStorage.getItem(themeKey) } catch {}
      applyTheme()
    }
  })
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return
    try { saved = localStorage.getItem(themeKey) } catch {}
    applyTheme()
  })
})()
