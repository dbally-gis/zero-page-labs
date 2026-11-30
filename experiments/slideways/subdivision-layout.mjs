// Map road-relative coordinates into the Spring subdivision presentation.
const wave = Math.PI / 72;
export const subdivisionOffset = x => 8 * Math.sin(wave * x);
export const subdivisionSlope = x => 8 * wave * Math.cos(wave * x);

export function subdivisionPose(x, y, heading) {
  return {
    x,
    y: y + subdivisionOffset(x),
    heading: Math.atan2(Math.sin(heading) + subdivisionSlope(x) * Math.cos(heading), Math.cos(heading))
  };
}

// Integrate the vehicle in street-world space, then return it to the neighborhood
// grid used by traffic routes and collision lookups.
export function stepSubdivision(step, state, ...args) {
  const pose = subdivisionPose(state.x, state.y, state.heading);
  const world = {...state, ...pose, vy:state.vy + subdivisionSlope(state.x) * state.vx};
  step(world, ...args);
  const slope = subdivisionSlope(world.x);
  const cosine = Math.cos(world.heading);
  Object.assign(state, world, {
    y:world.y - subdivisionOffset(world.x),
    vy:world.vy - slope * world.vx,
    heading:Math.atan2(Math.sin(world.heading) - slope * cosine, cosine)
  });
  return state;
}
