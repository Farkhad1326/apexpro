import React from 'react';
import LockedModule from '@/client/features/dashboard/components/LockedModule';
import useMembership from '@/client/features/membership/hooks/useMembership'; // ✅ Sənin mükəmməl Hook-un!

const ProGuard = ({ children, featureName, featureDesc }) => {
  // ✅ Sənin yazdığın məntiqdən isElite dəyərini çəkirik
  const { isElite } = useMembership(); 

  // Əgər istifadəçi Elite-dirsə (LS-də qeydi varsa), səhifəni aç.
  if (isElite) {
    return <>{children}</>;
  }

  // Əgər Elite DEYİLSƏ, blurlanmış qarmağı göstər.
  return (
    <LockedModule title={featureName} description={featureDesc}>
      <div className="pointer-events-none select-none overflow-hidden h-full">
        {children}
      </div>
    </LockedModule>
  );
};

export default ProGuard;