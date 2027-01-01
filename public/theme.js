/* Runs before styles and hydration. Keep the key and colors aligned with interactions.ts. */
try {
  if (localStorage.getItem('portfolio.theme') === 'light') {
    document.documentElement.classList.replace('dark', 'light')
    document.querySelector('meta[name="theme-color"]').content = '#f8faff'
  }
} catch {
  // Static HTML supplies the dark default.
}
