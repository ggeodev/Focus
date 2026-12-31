import React from 'react';

interface AvatarProps {
  src?: string;
  name?: string;
  size?: number;          // px
  className?: string;
  ring?: boolean;
}

const initialOf = (name?: string) => (name || '?').trim().charAt(0).toUpperCase() || '?';

/** Foto de perfil redonda; sem foto, mostra a inicial do nome sobre um degradê. */
const Avatar: React.FC<AvatarProps> = ({ src, name, size = 40, className = '', ring = false }) => (
  <span
    className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${ring ? 'ring-2 ring-white/40' : ''} ${className}`}
    style={{ width: size, height: size, background: src ? undefined : 'linear-gradient(135deg,#6366f1,#ec4899)' }}
  >
    {src
      ? <img src={src} alt={name ? `Foto de ${name}` : 'Foto de perfil'} className="w-full h-full object-cover" draggable={false} />
      : <span className="font-black text-white" style={{ fontSize: Math.round(size * 0.42) }} aria-hidden="true">{initialOf(name)}</span>}
  </span>
);

export default Avatar;
