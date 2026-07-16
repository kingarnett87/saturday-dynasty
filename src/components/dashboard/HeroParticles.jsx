const PARTICLES = Array.from(
  { length: 28 },
  (_, index) => ({
    id: index,
    left: `${(index * 17 + 6) % 100}%`,
    delay: `${(index % 7) * 0.45}s`,
    duration: `${2.8 + (index % 5) * 0.6}s`,
    size: `${4 + (index % 4) * 2}px`,
    tone:
      index % 3 === 0
        ? "gold"
        : index % 3 === 1
          ? "white"
          : "navy",
  })
);

export default function HeroParticles() {
  return (
    <div
      className="sd-hero-particles"
      aria-hidden="true"
    >
      {PARTICLES.map((particle) => (
        <span
          key={particle.id}
          className={`sd-hero-particles__piece sd-hero-particles__piece--${particle.tone}`}
          style={{
            left: particle.left,
            animationDelay: particle.delay,
            animationDuration: particle.duration,
            width: particle.size,
            height: particle.size,
          }}
        />
      ))}
    </div>
  );
}
