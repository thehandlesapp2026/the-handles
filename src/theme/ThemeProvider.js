import React, { createContext, useContext, useMemo, useState } from 'react';
import { getTheme } from './tokens';

const ThemeContext = createContext({
  theme: getTheme('light'),
  mode: 'light',
  setMode: () => {},
  toggleMode: () => {},
});

// Front experience uses dark ink (#1E212D). Product surfaces use light canvas.
export const ThemeProvider = ({ children, initialMode = 'light' }) => {
  const [mode, setMode] = useState(initialMode === 'dark' ? 'dark' : 'light');

  const value = useMemo(
    () => ({
      theme: getTheme(mode),
      mode,
      setMode: (next) => setMode(next === 'dark' ? 'dark' : 'light'),
      toggleMode: () => setMode((current) => (current === 'dark' ? 'light' : 'dark')),
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
