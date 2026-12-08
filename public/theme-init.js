(function () {
  try {
    var t = localStorage.getItem('jsa_theme')
    var d = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)
    if (d) {
      document.documentElement.classList.add('dark')
    }
  }
  catch {
    // Ignore storage/matchMedia errors
  }
})()
