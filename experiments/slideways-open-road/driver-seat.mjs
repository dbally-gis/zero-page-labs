// Canonical left-hand cockpit. The UK mode reflects the complete rendered
// canvas once, including the road, the wheel and both mirror textures.
export const driverAxis=.38
export const eyeSide=life=>(life.lean||0)-.41
export function forwardAxis(look=0){
 // Ease out of the asymmetric frustum when the driver turns to look sideways.
 return .5+(driverAxis-.5)*Math.max(0,1-Math.abs(look)/.85)
}
export function projectSeat(cam,fov,axis){
 // Shift the projection plane without yawing the car or changing its FOV.
 const offset=(.5-axis)*2*Math.tan(fov*Math.PI/360)*cam.aspect*cam.getFilmWidth()
 if(cam.fov===fov&&cam.filmOffset===offset)return
 cam.fov=fov;cam.filmOffset=offset;cam.updateProjectionMatrix()
}
export function mirrorLayout(g,width,height){
 const trip=g.yard?.id==='lot'
 const lot=g.yard?.id==='market'||trip&&g.backCamera&&!g.life.check
 const backing=!!(lot||!trip&&g.yard&&g.reverse)
 const mw=lot?Math.min(width*.53,height*.88,850):backing?Math.min(420,width*.31):g.life.check?Math.min(544,width*.42):Math.min(256,width*.195)
 const center=width*((backing||g.life.check) ? .5 : .62)
 return {trip,lot,backing,mw,mh:mw/(backing?2:4),center}
}
