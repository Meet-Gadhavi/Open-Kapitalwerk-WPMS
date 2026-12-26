import React, { useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Delete02Icon, Upload01Icon } from '@hugeicons/core-free-icons';
import { PORTFOLIO_ICONS } from '../utils/portfolioIcons';
import { isCustomImageIcon } from './PortfolioAvatar';

interface PortfolioIconPickerProps {
  value?: string;
  onChange: (nextIcon: string) => void;
  buttonSizeClass?: string;
}

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export const PortfolioIconPicker: React.FC<PortfolioIconPickerProps> = ({
  value = 'briefcase',
  onChange,
  buttonSizeClass = 'h-9 w-9',
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const hasCustomImage = isCustomImageIcon(value);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, WebP, SVG).');
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError('Image must be 2 MB or smaller.');
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.onerror = () => setUploadError('Could not read the selected image.');
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {PORTFOLIO_ICONS.map((opt) => {
          const selected = !hasCustomImage && value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              title={opt.label}
              onClick={() => {
                setUploadError(null);
                onChange(opt.id);
              }}
              className={`flex ${buttonSizeClass} items-center justify-center rounded-lg border transition ${
                selected
                  ? 'border-[#5628D9] bg-[#5628D9] text-white shadow-sm'
                  : 'border-[#E6DEFF] bg-[#F8F6FF] text-slate-600 hover:border-[#5628D9] hover:bg-[#F4F0FF] hover:text-[#5628D9]'
              }`}
            >
              <HugeiconsIcon icon={opt.icon} size={17} strokeWidth={1.9} />
            </button>
          );
        })}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-[#D4C6FB] bg-[#F8F6FF] px-3 text-xs font-semibold text-[#5628D9] transition hover:border-[#5628D9] hover:bg-[#F4F0FF]"
        >
          <HugeiconsIcon icon={Upload01Icon} size={15} strokeWidth={2} />
          <span>{hasCustomImage ? 'Change image' : 'Upload image'}</span>
        </button>

        {hasCustomImage && (
          <div className="flex items-center gap-1.5 rounded-lg border border-[#5628D9] bg-[#F4F0FF] p-1 pr-2">
            <img
              src={value}
              alt="Custom portfolio icon"
              className="h-7 w-7 rounded-md object-cover"
            />
            <button
              type="button"
              onClick={() => onChange('briefcase')}
              title="Remove custom image"
              className="text-slate-500 transition hover:text-rose-600"
            >
              <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />
            </button>
          </div>
        )}
      </div>

      {uploadError && (
        <p className="text-[11px] font-medium text-rose-600">{uploadError}</p>
      )}
    </div>
  );
};
