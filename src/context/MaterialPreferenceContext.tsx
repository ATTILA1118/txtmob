import { createContext, useContext, useState, ReactNode } from 'react';
import { Material } from '../lib/types';

interface MaterialPreference {
  corpMaterial: Material | null;
  frontMaterial: Material | null;
  withFront: boolean;
}

interface MaterialPreferenceContextType {
  preference: MaterialPreference;
  setCorpPreference: (mat: Material | null) => void;
  setFrontPreference: (mat: Material | null, withFront: boolean) => void;
}

const MaterialPreferenceContext = createContext<MaterialPreferenceContextType | null>(null);

export function MaterialPreferenceProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<MaterialPreference>({
    corpMaterial: null,
    frontMaterial: null,
    withFront: false,
  });

  const setCorpPreference = (mat: Material | null) => {
    setPreference(prev => ({ ...prev, corpMaterial: mat }));
  };

  const setFrontPreference = (mat: Material | null, withFront: boolean) => {
    setPreference(prev => ({ ...prev, frontMaterial: mat, withFront }));
  };

  return (
    <MaterialPreferenceContext.Provider value={{ preference, setCorpPreference, setFrontPreference }}>
      {children}
    </MaterialPreferenceContext.Provider>
  );
}

export function useMaterialPreference() {
  const ctx = useContext(MaterialPreferenceContext);
  if (!ctx) throw new Error('useMaterialPreference must be used within MaterialPreferenceProvider');
  return ctx;
}
