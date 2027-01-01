import { Crosshair, Flame, Shield, Sparkles } from 'lucide-react';
import type { HeroClassId } from '../game/types';

export function HeroGlyph({ heroId, className = 'w-5 h-5' }: { heroId: HeroClassId; className?: string }) {
  if (heroId === 'blaze') return <Flame className={className} />;
  if (heroId === 'aegis') return <Shield className={className} />;
  if (heroId === 'viper') return <Crosshair className={className} />;
  return <Sparkles className={className} />;
}
