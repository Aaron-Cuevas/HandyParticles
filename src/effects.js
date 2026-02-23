export const EFFECTS = [
  { key: "calma", name: "Calma" },
  { key: "explosion", name: "Explosión" }
];

export function triggerEffect(state) {
  if (state.effectKey === "explosion") triggerExplosion(state);
}

function triggerExplosion(state) {
  state.burstT = 0.55;
  const N = state.count;

  for (let i = 0; i < N; i++) {
    const bi = i * 3;
    state.positions[bi+0] = 0;
    state.positions[bi+1] = 0;
    state.positions[bi+2] = 0;

    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);
    const speed = 1.3 + 2.8 * (Math.random() ** 0.5);

    state.velocity[bi+0] = speed * Math.sin(phi) * Math.cos(theta);
    state.velocity[bi+1] = speed * Math.cos(phi);
    state.velocity[bi+2] = speed * Math.sin(phi) * Math.sin(theta);
  }
}

export function stepEffects(state, dt) {
  if (state.burstT > 0) state.burstT -= dt;
}

export function burstActive(state) {
  return state.burstT > 0;
}
