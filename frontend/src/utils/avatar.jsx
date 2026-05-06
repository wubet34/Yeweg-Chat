const COLORS = [
  '#3b82f6','#8b5cf6','#ec4899','#f59e0b',
  '#10b981','#ef4444','#06b6d4','#f97316',
];

export function avatarColor(str = '') {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

export function Avatar({ name = '', size = 10, className = '' }) {
  const letter = name[0]?.toUpperCase() || '?';
  const bg = avatarColor(name);
  const px = `w-${size} h-${size}`;
  return (
    <div
      className={`${px} rounded-full flex items-center justify-center font-semibold text-white flex-shrink-0 select-none ${className}`}
      style={{ background: bg, fontSize: size <= 8 ? 11 : size <= 10 ? 13 : 16 }}
    >
      {letter}
    </div>
  );
}
