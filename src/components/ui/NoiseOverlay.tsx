export function NoiseOverlay() {
  return <svg aria-hidden="true" className="grain" width="100%" height="100%">
    <filter id="dust"><feTurbulence type="fractalNoise" baseFrequency=".91" numOctaves="2" stitchTiles="stitch"/></filter>
    <pattern id="grain" width="156" height="156" patternUnits="userSpaceOnUse">
      <rect width="156" height="156" filter="url(#dust)" />
    </pattern>
    <rect width="100%" height="100%" fill="url(#grain)" />
  </svg>;
}
