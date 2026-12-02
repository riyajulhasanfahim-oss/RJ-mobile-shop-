import React from 'react';

export const DEFAULT_BRAND_LOGO =
  '/assets/aistudio/file_00000000a9fc82118b9f2b1925b87856_6159a26a.png';

interface BrandLogoProps {
  compact?: boolean;
  inverted?: boolean;
  logoUrl?: string;
  storeName?: string;
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  inverted = false,
  logoUrl,
  storeName = 'RJ Mobile Shop',
  showTagline = true,
}) => {
  const trimmedLogo = logoUrl && logoUrl.trim().length > 0 ? logoUrl.trim() : '';
  const isCustomUploadedLogo =
    trimmedLogo.length > 0 && trimmedLogo !== DEFAULT_BRAND_LOGO;

  if (isCustomUploadedLogo) {
    return (
      <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
        <img
          src={trimmedLogo}
          alt={storeName}
          className={`${
            compact ? 'h-9 max-w-[148px]' : 'h-11 max-w-[180px]'
          } w-auto object-contain rounded-lg`}
        />
      </span>
    );
  }

  const trimmedName = (storeName || 'RJ Mobile Shop').trim();
  const hasRjPrefix = /^rj\s+/i.test(trimmedName);
  const restOfName = hasRjPrefix ? trimmedName.slice(2).trim() : '';

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 select-none text-left">
      {/* Official RJ Mobile Shop Circular Emblem */}
      <span
        className={`relative shrink-0 rounded-full overflow-hidden flex items-center justify-center bg-white ${
          compact
            ? 'w-10 h-10 sm:w-11 sm:h-11'
            : 'w-12 h-12 sm:w-14 sm:h-14'
        } ${
          inverted
            ? 'p-0.5 ring-2 ring-white/25 shadow-[0_6px_18px_rgba(0,0,0,0.35)]'
            : 'ring-1 ring-violet-200/90 shadow-[0_3px_12px_rgba(109,40,217,0.14)]'
        }`}
      >
        <img
          src={DEFAULT_BRAND_LOGO}
          alt={`${trimmedName} official logo`}
          className="w-full h-full object-contain scale-[1.03]"
        />
      </span>

      {/* Crisp Brand Wordmark & Official Tagline */}
      <span className="inline-flex flex-col leading-none">
        <span className="inline-flex items-baseline gap-1">
          {hasRjPrefix ? (
            <>
              <span
                className={`font-display font-extrabold tracking-tight ${
                  compact ? 'text-[17px] sm:text-xl' : 'text-xl sm:text-2xl'
                } ${
                  inverted
                    ? 'text-white'
                    : 'bg-gradient-to-r from-violet-700 via-blue-700 to-blue-600 bg-clip-text text-transparent'
                }`}
              >
                RJ
              </span>
              <span
                className={`font-display font-bold tracking-tight ${
                  compact ? 'text-[14px] sm:text-[15px]' : 'text-base sm:text-lg'
                } ${inverted ? 'text-blue-200' : 'text-slate-900'}`}
              >
                {restOfName}
              </span>
            </>
          ) : (
            <span
              className={`font-display font-extrabold tracking-tight ${
                compact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
              } ${inverted ? 'text-white' : 'text-slate-900'}`}
            >
              {trimmedName}
            </span>
          )}
        </span>

        {showTagline && (
          <span
            className={`mt-0.5 font-semibold tracking-wide ${
              compact ? 'text-[9.5px] sm:text-[10px]' : 'text-[11px]'
            } ${inverted ? 'text-slate-300/90' : 'text-slate-500'}`}
          >
            Buy Smart <span className="text-amber-500 mx-0.5">•</span> Live Better
          </span>
        )}
      </span>
    </span>
  );
};
