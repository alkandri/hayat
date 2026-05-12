import React, { useRef, useState, useEffect } from 'react';

export default function TiltWrapper({ children, style, className }) {
  const tiltRef = useRef(null);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (e) => {
    if (!tiltRef.current) return;
    
    const rect = tiltRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left; // x position within the element.
    const y = e.clientY - rect.top;  // y position within the element.
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    const rotateX = ((y - centerY) / centerY) * -5; // max 5 degrees
    const rotateY = ((x - centerX) / centerX) * 5;

    setRotation({ x: rotateX, y: rotateY });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setRotation({ x: 0, y: 0 });
  };

  return (
    <div 
      ref={tiltRef}
      className={className}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        perspective: '1000px',
        transformStyle: 'preserve-3d'
      }}
    >
      <div 
        style={{
          width: '100%',
          height: '100%',
          transition: isHovering ? 'none' : 'transform 0.5s ease',
          transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          transformStyle: 'preserve-3d'
        }}
      >
        {/* Shimmer effect on hover for premium feel */}
        {isHovering && (
           <div style={{
             position: 'absolute',
             top: 0, left: 0, right: 0, bottom: 0,
             background: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.05) 0%, transparent 60%)`,
             pointerEvents: 'none',
             zIndex: 10,
             borderRadius: 'inherit'
           }} />
        )}
        {children}
      </div>
    </div>
  );
}
