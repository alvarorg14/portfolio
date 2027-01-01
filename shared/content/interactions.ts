export type Theme = 'dark' | 'light'
export const themeKey = 'portfolio.theme'
export const themeColors = { dark: '#090c12', light: '#f8faff' }
export const resumeFilename = 'Alvaro-Rodriguez-Gonzalez-Resume.pdf'

export function restoreTheme(read: () => unknown): Theme {
  try {
    return read() === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function saveTheme(theme: Theme, write: (theme: Theme) => void) {
  try {
    write(theme)
  } catch {
    // The applied theme remains available for the current page session.
  }
}

export function primaryActivation(
  event: Pick<
    MouseEvent,
    | 'button'
    | 'defaultPrevented'
    | 'ctrlKey'
    | 'metaKey'
    | 'altKey'
    | 'shiftKey'
  >,
) {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.shiftKey
  )
}
