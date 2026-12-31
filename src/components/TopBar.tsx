import React from 'react';
import { ViewMode } from '../types/studio';

interface TopBarProps {
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  onOpenFinish: () => void;
}

const NAV_ITEMS: { id: ViewMode; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'studio', label: 'Studio' },
  { id: 'preview3d', label: '3D Preview' },
  { id: 'ar', label: 'AR View' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onOpenFinish,
}) => {
  return (
    <header className="shrink-0 h-15 bg-[#FFFFFF] border-b border-[rgba(24,24,27,0.09)] px-5 lg:px-7 flex items-center justify-between gap-8 z-30">
      {/* Zone 1: Single text element wordmark */}
      <button
        type="button"
        onClick={() => onSelectView('home')}
        className="font-display text-[19px] font-medium tracking-[-0.02em] text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
      >
        Form &amp; Keepsake
      </button>

      {/* Zone 2: 4 concise single-line text nav links */}
      <nav
        aria-label="Primary navigation"
        className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#18181B]'
                  : 'text-[#5D5D64] hover:text-[#18181B]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#1F4E46]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenFinish}
          className="px-4 py-2 text-[13px] font-medium text-white bg-[#1F4E46] hover:bg-[#173D37] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Finish &amp; Export
        </button>
      </div>
    </header>
  );
};
