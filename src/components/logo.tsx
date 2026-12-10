/** DevSign's picto, in the variant of the real theme. Decorative: the name is written next to it. */
export function AppIcon({ size = 32 }: { size?: number }) {
  return (
    <span aria-hidden className="inline-flex shrink-0" style={{ width: size, height: size }}>
      {(["light", "dark"] as const).map((theme) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={theme} src={`/brand/devsign/icon-${theme}.svg`} alt="" width={size} height={size} draggable={false} className={`theme-${theme}`} />
      ))}
    </span>
  );
}
