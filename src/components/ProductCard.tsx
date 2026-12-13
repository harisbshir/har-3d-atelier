import React, { useRef, useState } from 'react';
import { Box, Heart } from 'lucide-react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { GarmentView } from './GarmentView';
import { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
  index: number;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickAdd: (product: Product, size: string, quantity?: number, selectedColor?: string) => void;
  onSelectProduct: (
    product: Product,
    initialColorIdx?: number,
    initialLook?: 'primary' | 'hover' | 'studio3d'
  ) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  index,
  isWishlisted,
  onToggleWishlist,
  onQuickAdd,
  onSelectProduct,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const cardRef = useRef<HTMLElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const smoothX = useSpring(pointerX, { stiffness: 220, damping: 24, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 220, damping: 24, mass: 0.5 });

  const rotateX = useTransform(smoothY, [0, 1], [5.5, -5.5]);
  const rotateY = useTransform(smoothX, [0, 1], [-5.5, 5.5]);
  const parallaxImgX = useTransform(smoothX, [0, 1], [4, -4]);
  const parallaxImgY = useTransform(smoothY, [0, 1], [4, -4]);
  const sheenPercentX = useTransform(smoothX, [0, 1], [0, 100]);
  const sheenPercentY = useTransform(smoothY, [0, 1], [0, 100]);
  const specularSheen = useMotionTemplate`radial-gradient(circle 240px at ${sheenPercentX}% ${sheenPercentY}%, rgba(255, 250, 242, 0.34), rgba(183, 140, 91, 0.1) 44%, transparent 74%)`;

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    if (typeof window !== 'undefined' && !window.matchMedia('(pointer: fine)').matches) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    pointerX.set(nx);
    pointerY.set(ny);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    pointerX.set(0.5);
    pointerY.set(0.5);
  };

  const activeVariant =
    product.colorVariants[selectedColorIdx] || product.colorVariants[0];

  const waterfallDelay = Math.min((index % 4) * 0.1 + Math.floor(index / 4) * 0.08, 0.44);

  const resolvedHoverSrc =
    activeVariant?.hoverSrc ||
    (activeVariant?.src && product.hoverView.src === product.primaryView.src
      ? activeVariant.src
      : product.hoverView.src);

  return (
    <motion.article
      ref={cardRef}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.78,
        delay: waterfallDelay,
        ease: [0.16, 1, 0.3, 1],
      }}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        prefersReducedMotion
          ? undefined
          : {
              transformPerspective: 1150,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
      }
      className="group relative flex flex-col bg-[var(--har-card)] border border-[var(--har-border)] hover:border-[var(--har-accent)] hover:-translate-y-1.5 hover:shadow-[0_26px_54px_rgba(24,19,16,0.14),0_6px_16px_rgba(63,42,29,0.09)] transition-all duration-300 will-change-transform"
    >
      {/* Architectural Double-Framed Product Studio Stage */}
      <div className="relative aspect-[3/4] w-full p-2 sm:p-2.5 bg-[var(--har-surface)] border-b border-[var(--har-border)] overflow-hidden har-preserve-3d">
        <div className="relative w-full h-full bg-white border border-[var(--har-border)]/80 overflow-hidden shadow-[inset_0_0_26px_rgba(24,19,16,0.04)]">
          <button
            type="button"
            onClick={() => onSelectProduct(product, selectedColorIdx)}
            className="block w-full h-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[var(--har-accent)]"
            aria-label={`View ${product.title}`}
          >
            {/* Image 1: Full isolated garment with subtle cursor depth shift */}
            <motion.div
              style={prefersReducedMotion ? undefined : { x: parallaxImgX, y: parallaxImgY }}
              className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isHovered ? 'opacity-0 scale-[1.04]' : 'opacity-100 scale-100'
              }`}
            >
              <GarmentView
                config={product.primaryView}
                overrideSrc={activeVariant?.src}
                overrideFilter={activeVariant?.filter}
                alt={`${product.title} — ${activeVariant?.name || product.colorName}`}
              />
            </motion.div>

            {/* Image 2: Detail / Secondary view on hover */}
            <motion.div
              style={prefersReducedMotion ? undefined : { x: parallaxImgX, y: parallaxImgY }}
              className={`absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.98]'
              }`}
            >
              <GarmentView
                config={product.hoverView}
                overrideSrc={resolvedHoverSrc}
                overrideFilter={activeVariant?.filter}
                alt={`${product.title} alternate view`}
              />
            </motion.div>
          </button>

          {/* Cursor-Reactive Studio Specular Reflection */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{ backgroundImage: specularSheen }}
              className={`pointer-events-none absolute inset-0 z-[5] transition-opacity duration-300 ${
                isHovered ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Top-Right Floating Controls: Direct 3D Studio Pill + Wishlist Toggle */}
          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5 har-depth-layer-sm">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectProduct(product, selectedColorIdx, 'studio3d');
              }}
              aria-label={`Inspect ${product.title} in 3D`}
              title="Inspect in 3D"
              className="h-8 px-2 flex items-center gap-1 bg-white/95 border border-[var(--har-border)] text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-[var(--har-ink)] hover:bg-[var(--har-accent)] hover:text-[var(--har-button-text)] hover:border-[var(--har-accent)] transition-colors cursor-pointer sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Box size={11} />
              <span>3D</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product.id);
              }}
              aria-label={isWishlisted ? `Remove ${product.title} from saved` : `Save ${product.title}`}
              className="w-8 h-8 flex items-center justify-center bg-white/95 border border-[var(--har-border)] text-[var(--har-ink)] hover:border-[var(--har-accent)] transition-colors cursor-pointer"
            >
              <Heart
                size={14}
                className={
                  isWishlisted
                    ? 'fill-[var(--har-accent)] text-[var(--har-accent)]'
                    : 'text-[var(--har-muted)]'
                }
              />
            </button>
          </div>

          {/* Minimal 01 / 02 View Progress Bar */}
          <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none flex items-center gap-1 bg-white/95 px-2 py-1 border border-[var(--har-border)] har-depth-layer-sm">
            <span
              className={`w-3.5 h-[2px] transition-colors duration-300 ${
                !isHovered ? 'bg-[var(--har-accent)]' : 'bg-[var(--har-border)]'
              }`}
            />
            <span
              className={`w-3.5 h-[2px] transition-colors duration-300 ${
                isHovered ? 'bg-[var(--har-accent)]' : 'bg-[var(--har-border)]'
              }`}
            />
          </div>

          {/* Slide-Up Quick-Add Size Bar on Hover */}
          <div
            className={`absolute inset-x-0 bottom-0 z-10 bg-white/95 border-t border-[var(--har-border)] px-2.5 py-2 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] har-depth-layer-md ${
              isHovered ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0 pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickAdd(product, size, 1, activeVariant?.name || product.colorName);
                  }}
                  className="min-w-[28px] h-6 px-2 text-[11px] font-semibold text-[var(--har-ink)] bg-[var(--har-surface)] border border-[var(--har-border)] hover:bg-[var(--har-accent)] hover:text-[var(--har-button-text)] hover:border-[var(--har-accent)] transition-colors cursor-pointer"
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tailored Framed Card Footer */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-2.5 bg-[var(--har-card)]">
        <div className="flex items-start justify-between gap-2.5">
          <button
            type="button"
            onClick={() => onSelectProduct(product, selectedColorIdx)}
            className="font-display text-left text-[17px] font-semibold text-[var(--har-ink)] hover:text-[var(--har-accent)] transition-colors line-clamp-1 cursor-pointer leading-snug"
          >
            {product.title}
          </button>
          <span className="font-mono text-[13px] font-medium text-[var(--har-accent)] tabular-nums shrink-0 pt-0.5">
            ${product.price}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--har-border)]/70">
          <span className="text-[11px] font-medium text-[var(--har-muted)] truncate">
            {product.category} <span aria-hidden="true">·</span>{' '}
            {activeVariant?.name || product.colorName}
          </span>

          {/* Interactive 3-Color Swatches */}
          <div className="flex items-center gap-1.5 shrink-0">
            {product.colorVariants.map((variant, i) => {
              const active = i === selectedColorIdx;
              return (
                <button
                  key={`${product.id}-c-${variant.name}`}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedColorIdx(i);
                  }}
                  aria-label={`Preview ${variant.name}`}
                  title={variant.name}
                  className={`w-3.5 h-3.5 rounded-full border transition-transform cursor-pointer ${
                    active
                      ? 'border-white ring-1 ring-[var(--har-accent)] scale-115'
                      : 'border-[var(--har-border)] hover:scale-110'
                  }`}
                  style={{ backgroundColor: variant.hex }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
