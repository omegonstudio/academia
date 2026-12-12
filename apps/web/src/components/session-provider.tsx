'use client';

import {
  DEFAULT_ACADEMY_TIMEZONE,
  type SessionUser,
} from '@academia/shared';
import {
  createContext,
  useContext,
  type ReactNode,
} from 'react';

type SessionContextValue = {
  user: SessionUser;
  academyTimezone: string;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({
  user,
  academyTimezone = DEFAULT_ACADEMY_TIMEZONE,
  children,
}: {
  user: SessionUser;
  academyTimezone?: string;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={{ user, academyTimezone }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSessionUser(): SessionUser {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useSessionUser must be used within SessionProvider');
  }
  return value.user;
}

export function useAcademyTimezone(): string {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useAcademyTimezone must be used within SessionProvider');
  }
  return value.academyTimezone;
}

/** Viewer display/scheduling TZ: personal preference or academy fallback. */
export function useViewerTimezone(): string {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('useViewerTimezone must be used within SessionProvider');
  }
  return value.user.timezone ?? value.academyTimezone;
}

/** Server-derived commercial access scope (#66). Staff are always FULL. */
export function useAccessScope(): SessionUser['accessScope'] {
  return useSessionUser().accessScope;
}
