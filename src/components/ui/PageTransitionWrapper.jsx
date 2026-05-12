import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function PageTransitionWrapper({ children }) {
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 400); // 400ms skeleton transition

    return () => clearTimeout(timer);
  }, [location.pathname]);

  if (isLoading) {
    return (
      <div className="animate-fade-in-up" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        {/* Header Skeleton */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="skeleton" style={{ width: '250px', height: '40px', borderRadius: '8px', marginBottom: '1rem' }}></div>
            <div className="skeleton" style={{ width: '400px', height: '20px', borderRadius: '8px' }}></div>
          </div>
          <div className="skeleton" style={{ width: '150px', height: '45px', borderRadius: '12px' }}></div>
        </div>

        {/* Action Buttons Skeleton */}
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="skeleton" style={{ width: '120px', height: '40px', borderRadius: '100px' }}></div>
          <div className="skeleton" style={{ width: '120px', height: '40px', borderRadius: '100px' }}></div>
          <div className="skeleton" style={{ width: '120px', height: '40px', borderRadius: '100px' }}></div>
        </div>

        {/* Hero Cards Skeleton */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 320px) minmax(0, 1fr)', gap: '1.5rem' }}>
           <div className="skeleton" style={{ height: '350px', borderRadius: '24px' }}></div>
           <div className="skeleton" style={{ height: '350px', borderRadius: '24px' }}></div>
        </div>

        {/* Lower Grid Skeleton */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
           <div className="skeleton" style={{ height: '104px', borderRadius: '16px' }}></div>
           <div className="skeleton" style={{ height: '104px', borderRadius: '16px' }}></div>
           <div className="skeleton" style={{ height: '104px', borderRadius: '16px' }}></div>
           <div className="skeleton" style={{ height: '104px', borderRadius: '16px' }}></div>
           <div className="skeleton" style={{ height: '104px', borderRadius: '16px' }}></div>
        </div>
      </div>
    );
  }

  return children;
}
