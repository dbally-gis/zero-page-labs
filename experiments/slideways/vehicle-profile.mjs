export const LEARNING_TRUCK={name:'Crew-cab pickup 4×4',car:'pickup',range:'2H',tires:'allseason',tc:true,gear:'D'};
export const DRIVE_MODES={'2H':'2WD','4A':'4WD Auto','4H':'4WD High','4L':'4WD Low'};
export const driveModeName=range=>DRIVE_MODES[range]??range;
export function driveModeHint(range){
 return range==='2H'?'2WD: rear-wheel drive for normal dry-road driving.':range==='4A'?'4WD Auto: adds front-wheel drive when traction demand exceeds rear-axle grip. Suitable for changing road conditions.':range==='4H'?'4WD High: both axles driven for loose or slippery ground. Avoid dry pavement; driveline binding is not modeled.':'4WD Low: low-speed pulling and engine braking on loose or slippery ground. Real shifts require the manual’s Neutral/low-speed procedure; this setup selector restarts the run.';
}
