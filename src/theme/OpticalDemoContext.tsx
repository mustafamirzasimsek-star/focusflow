import { createContext, useContext, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

// Web opt-in only; each page load starts on the original interface.
const available = Platform.OS === 'web';
const OpticalDemoContext = createContext({ available: false, enabled: false, setEnabled: (_enabled: boolean) => {} });

export function OpticalDemoProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  return (
    <OpticalDemoContext.Provider value={{ available, enabled: available && enabled, setEnabled }}>
      {children}
    </OpticalDemoContext.Provider>
  );
}

export function useOpticalDemo() {
  return useContext(OpticalDemoContext);
}
