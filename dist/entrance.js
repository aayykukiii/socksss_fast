(() => {
  const root = document.documentElement
  if (!root.classList.contains('has-entrance')) return

  const portal = document.getElementById('sock-portal')
  const storefront = document.getElementById('storefront')
  const canvas = document.getElementById('sock-canvas')
  const entry = document.getElementById('sock-entry')
  const curtain = document.getElementById('sock-curtain')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let scene
  let entering = false
  storefront.inert = true

  function useStill() {
    if (scene || entering) return
    entry.style.removeProperty('--pin-x')
    entry.style.removeProperty('--pin-y')
    entry.dataset.side = 'right'
    portal.dataset.mode = 'still'
  }

  const loadingTimer = setTimeout(useStill, 1800)
  import('./sock-scene.js')
    .then(({ createSockScene }) => {
      if (entering) return
      scene = createSockScene(canvas, { hotspot: entry, curtain, reducedMotion })
      portal.dataset.mode = 'interactive'
    })
    .catch(useStill)
    .finally(() => clearTimeout(loadingTimer))

  canvas.addEventListener('webglcontextlost', () => {
    if (entering || !scene) return
    scene.dispose()
    scene = undefined
    useStill()
  })

  function openStore() {
    scene?.dispose()
    try { sessionStorage.setItem('volna-entered', '1') } catch {}
    storefront.inert = false
    root.classList.remove('has-entrance', 'is-unveiling')
    document.getElementById('store-title').focus({ preventScroll: true })
  }

  entry.addEventListener('click', async () => {
    if (entering) return
    entering = true
    portal.classList.add('is-entering')
    entry.disabled = true

    if (reducedMotion.matches) {
      openStore()
      return
    }

    if (scene) {
      try {
        await scene.dive()
      } catch {
        curtain.style.setProperty('--darkness', 1)
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 420))
    }

    root.classList.add('is-unveiling')
    setTimeout(openStore, 660)
  })
})()
