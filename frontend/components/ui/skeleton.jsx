import React from 'react';

/**
 * Componente Skeleton para mostrar estados de carga
 */
const Skeleton = ({ className = '', ...props }) => {
  return (
    <div
      className={`animate-pulse bg-gray-200 rounded ${className}`}
      {...props}
    />
  );
};

export { Skeleton };
export default Skeleton;
