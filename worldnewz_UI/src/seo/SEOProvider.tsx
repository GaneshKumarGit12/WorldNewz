import type { ReactNode } from 'react';

interface SEOProviderProps {
  children: ReactNode;
}

// SEOMeta and JSONLDSchemas manage <head> directly in a React 19-safe way
// without relying on react-helmet-async's HelmetProvider.
export const SEOProvider = ({ children }: SEOProviderProps) => <>{children}</>;
