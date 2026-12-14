// Shared by the rendered mirrors and the frozen plan view.
export const backupSpec={fov:68,aspect:2,offset:-2.1}
export function mirrorSpec(side,adjustment=0){
 return side?{fov:31,aspect:1.85,arm:1.08,angle:.27+adjustment}:{fov:22,aspect:4,arm:0,angle:0}
}
