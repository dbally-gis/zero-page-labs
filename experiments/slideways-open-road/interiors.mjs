// Window-local rays meet a virtual room behind each pane. Use the active
// camera so a reflection or a look in the mirror has its own perspective.
export function interiors(mat){
 const day={value:1},base=mat.onBeforeCompile
 mat.customProgramCacheKey=()=> 'cedar-rooms-1'
 mat.onBeforeCompile=s=>{
  base(s)
  s.uniforms.sun73=day
  const vary='varying vec3 pane73; varying vec3 ray73; varying float address73;\n'
  s.vertexShader=vary+s.vertexShader.replace('#include <project_vertex>',`
   address73=-1.; pane73=vec3(0.); ray73=vec3(0.);
   #ifdef USE_INSTANCING
    mat4 building73=modelMatrix*instanceMatrix;
    vec3 x73=building73[0].xyz,y73=building73[1].xyz,z73=building73[2].xyz;
    vec3 dims73=vec3(length(x73),length(y73),length(z73));
    if(dims73.y>1.2&&min(dims73.x,dims73.z)<.3){
     bool side73=dims73.x<dims73.z;
     vec3 eye73=(building73*vec4(transformed,1.)).xyz-cameraPosition;
     vec3 drift73=(eye73*mat3(x73,y73,z73))/dims73;
     ray73=side73?drift73.zyx:drift73;
     pane73=side73?position.zyx:position;
     address73=fract(sin(dot(building73[3].xyz,vec3(.79,4.47,2.13)))*783.3);
    }
   #endif
   #include <project_vertex>`)
  s.fragmentShader=vary+'uniform float sun73;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(address73>=0.&&abs(pane73.z)>.49){
    vec2 pane=pane73.xy;
    vec2 slope=ray73.xy/max(.01,abs(ray73.z));
    vec2 wall=(vec2(.86,.78)-sign(slope)*pane)/max(abs(slope),vec2(.001));
    float depth=min(min(wall.x,wall.y),1.48);
    vec2 hit=pane+slope*depth;
    vec3 plaster=mix(vec3(.43,.34,.25),vec3(.16,.27,.28),address73);
    if(depth>1.47){
     vec2 frame=abs(hit-vec2(.17,.14));
     if(frame.x<.31&&frame.y<.24)plaster=(frame.x<.27&&frame.y<.20)?vec3(.16,.21,.17):vec3(.061,.04,.025);
     if(hit.y<-.21+.04*sin(hit.x*8.))plaster*=.23;
    }else if(hit.y<-.77)plaster*=.26;
    else if(abs(hit.x)>.85)plaster*=.58;
    float lamp=1.-smoothstep(.16,.84,sun73);
    lamp*=smoothstep(.14,.28,address73);
    float glow=exp(-3.*length(hit-vec2(-.31,.08)));
    vec3 room=plaster*(.11+sun73*.29+lamp*vec3(2.05,1.44,.76)*(.57+glow));
    float blind=smoothstep(.19,.22,abs(pane.x)-.25*address73);
    room=mix(room,vec3(.55,.39,.24)*(.09+lamp*.88+sun73*.23)*(.78+.22*cos(pane.x*92.)),blind*.84);
    float sheen=pow(1.-abs(ray73.z)/max(.01,length(ray73)),3.);
    vec3 glass=vec3(.18,.32,.44)*(.08+sun73)*(.75+.25*sin(3.*slope.x+address73*7.));
    outgoingLight=mix(room,glass,.17+.52*sheen);
   }
   #include <opaque_fragment>`)
 }
 return v=>{day.value=v}
}
