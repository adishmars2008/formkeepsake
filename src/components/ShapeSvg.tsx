import React from 'react';
import { ShapeKind } from '../types/studio';

interface ShapeSvgProps {
  shape: ShapeKind;
  fill?: string;
  stroke?: string;
  strokeWidthPx?: number;
  className?: string;
}

export const ShapeSvg: React.FC<ShapeSvgProps> = ({
  shape,
  fill = 'transparent',
  stroke = '#18181B',
  strokeWidthPx = 2,
  className = 'w-full h-full',
}) => {
  switch (shape) {
    case 'frame-border':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className}>
          <rect
            x="2"
            y="2"
            width="96"
            height="96"
            fill={fill}
            stroke={stroke}
            strokeWidth={strokeWidthPx}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 100 120" preserveAspectRatio="none" className={className}>
          <path
            d="M 0 120 L 0 50 A 50 50 0 0 1 100 50 L 100 120 Z"
            fill={fill}
            stroke={stroke === 'transparent' ? 'none' : stroke}
            strokeWidth={strokeWidthPx}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className}>
          <ellipse
            cx="50"
            cy="50"
            rx="49"
            ry="49"
            fill={fill}
            stroke={stroke === 'transparent' ? 'none' : stroke}
            strokeWidth={strokeWidthPx}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'pill-line':
      return (
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" className={className}>
          <rect x="0" y="1" width="100" height="8" rx="4" fill={fill === 'transparent' ? stroke : fill} />
        </svg>
      );
    case 'botanical-sprig': {
      const ink = stroke !== 'transparent' ? stroke : fill;
      const leafFill = fill !== 'transparent' ? fill : stroke;
      return (
        <svg viewBox="-50 -56 100 112" className={className}>
          <path d="M 0 44 Q -4 0 2 -42" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M -1 20 Q -12 8 -22 4 Q -11 24 -1 20 Z" fill={leafFill} />
          <path d="M 0 12 Q 12 0 22 -2 Q 10 16 0 12 Z" fill={leafFill} />
          <path d="M -2 -4 Q -12 -16 -20 -20 Q -10 0 -2 -4 Z" fill={leafFill} />
          <path d="M 0 -12 Q 11 -24 20 -26 Q 9 -8 0 -12 Z" fill={leafFill} />
          <ellipse cx="2" cy="-44" rx="5" ry="10" transform="rotate(5 2 -44)" fill={leafFill} />
        </svg>
      );
    }
    case 'sunburst': {
      const ink = stroke !== 'transparent' ? stroke : fill;
      const rays = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <line
            key={i}
            x1={Math.cos(a) * 28}
            y1={Math.sin(a) * 28}
            x2={Math.cos(a) * 44}
            y2={Math.sin(a) * 44}
            stroke={ink}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        );
      });
      return (
        <svg viewBox="-50 -50 100 100" className={className}>
          <circle cx="0" cy="0" r="20" fill={fill !== 'transparent' ? fill : ink} />
          {rays}
        </svg>
      );
    }
    case 'star-four':
      return (
        <svg viewBox="0 0 100 100" className={className}>
          <path
            d="M 50 0 Q 56 44 100 50 Q 56 56 50 100 Q 44 56 0 50 Q 44 44 50 0 Z"
            fill={fill !== 'transparent' ? fill : stroke}
          />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="-50 -50 100 100" className={className}>
          <path
            d="M 0 38 C -55 5 -45 -45 0 -12 C 45 -45 55 5 0 38 Z"
            fill={fill !== 'transparent' ? fill : stroke}
          />
        </svg>
      );
    case 'wave-divider':
      return (
        <svg viewBox="-50 -20 100 40" preserveAspectRatio="none" className={className}>
          <path
            d="M -50 0 C -25 -18 -8 18 0 0 C 8 -18 25 18 50 0"
            fill="none"
            stroke={stroke !== 'transparent' ? stroke : fill}
            strokeWidth={Math.max(2, strokeWidthPx)}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'corner-ornament':
      return (
        <svg viewBox="-50 -50 100 100" className={className}>
          <path
            d="M -46 10 L -46 -46 L 10 -46 M -32 2 L -32 -32 L 2 -32"
            fill="none"
            stroke={stroke !== 'transparent' ? stroke : fill}
            strokeWidth={Math.max(2, strokeWidthPx)}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
  }
};
