import React from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { getPortfolioIcon } from '../utils/portfolioIcons';

interface PortfolioAvatarProps {
  icon?: string;
  size?: number;
  className?: string;
}

export const isCustomImageIcon = (icon?: string): boolean =>
  typeof icon === 'string' && icon.startsWith('data:image/');

export const PortfolioAvatar: React.FC<PortfolioAvatarProps> = ({
  icon,
  size = 15,
  className = '',
}) => {
  if (isCustomImageIcon(icon)) {
    return (
      <img
        src={icon}
        alt="Portfolio icon"
        className={`h-full w-full rounded-[inherit] object-cover ${className}`}
      />
    );
  }
  return <HugeiconsIcon icon={getPortfolioIcon(icon)} size={size} strokeWidth={2} className={className} />;
};
