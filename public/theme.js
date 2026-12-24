// Runs before the first paint, so the page never flashes the other theme. It is a file and not an
// inline script because the content security policy only allows scripts from this site.
;(() => {
  let theme
  try {
    theme = localStorage.getItem('growpath-theme')
  } catch {
    // Storage can be blocked: the page then follows the device.
  }
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  document.documentElement.dataset.theme = theme
})()
