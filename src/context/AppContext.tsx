import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { TRANSLATIONS, type TranslationDict } from '../i18n/translations';
import { api, setAuthToken } from '../services/api';
import type { LanguageCode, Organization, UserRecord } from '../types';

interface AppContextValue {
  user: UserRecord | null;
  organization: Organization | null;
  unreadNotifications: number;
  language: LanguageCode;
  t: TranslationDict;
  setLanguage: (lang: LanguageCode) => void;
  setSession: (token: string, user: UserRecord, org?: Organization | null) => void;
  refreshSession: () => Promise<void>;
  logout: () => void;
  setUnreadNotifications: (count: number) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [language, setLanguageState] = useState<LanguageCode>('en');

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
  }, []);

  const setSession = useCallback((token: string, nextUser: UserRecord, nextOrg?: Organization | null) => {
    setAuthToken(token);
    setUser(nextUser);
    if (nextOrg !== undefined) {
      setOrganization(nextOrg);
    }
    if (nextUser.preferredLanguage) {
      setLanguageState(nextUser.preferredLanguage);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get<{
        user: UserRecord;
        organization?: Organization;
        unreadNotifications: number;
      }>('/auth/me');
      setUser(res.data.user);
      setOrganization(res.data.organization ?? null);
      setUnreadNotifications(res.data.unreadNotifications ?? 0);
    } catch {
      // Keep quiet if token expired
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setOrganization(null);
    setUnreadNotifications(0);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        organization,
        unreadNotifications,
        language,
        t: TRANSLATIONS[language],
        setLanguage,
        setSession,
        refreshSession,
        logout,
        setUnreadNotifications,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
