import React from 'react';
import iconImage from '../assets/vetsdrugs_icon.png';

type AppLogoProps = {
  className?: string;
  imageClassName?: string;
  titleClassName?: string;
};

export function AppLogo({ className = '', imageClassName = '', titleClassName = '' }: AppLogoProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`.trim()}>
      <img
        src={iconImage}
        alt="VetsDrugs App Icon"
        className={`h-8 w-8 rounded-lg object-cover ${imageClassName}`.trim()}
      />
      <span className={titleClassName}>VetsDrugs</span>
    </div>
  );
}