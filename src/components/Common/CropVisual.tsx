import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

interface CropVisualProps {
  cropName: string;
  imageUrl: string | null;
  className?: string;
}

export const CropVisual: React.FC<CropVisualProps> = ({
  cropName,
  imageUrl,
  className = 'w-full h-36',
}) => {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#EEF1EA] dark:bg-[#1B241E] ${className}`}>
        <img
          src={imageUrl}
          alt={cropName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#EEF3EA] via-[#E4EDE0] to-[#D8E5D1] dark:from-[#1B261E] dark:via-[#162019] dark:to-[#121A15] flex flex-col items-center justify-center px-4 text-center ${className}`}
    >
      <div className="w-10 h-10 rounded-md bg-white/85 dark:bg-[#223026] border border-[#D4DDD0] dark:border-[#2E4034] flex items-center justify-center text-[#245B36] dark:text-[#7BB466] mb-2">
        <Sprout className="w-5 h-5" />
      </div>
      <span className="text-xs font-medium text-[#27332A] dark:text-[#DCE5DC]">{cropName}</span>
    </div>
  );
};
