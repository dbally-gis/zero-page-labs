import {wiperAngle} from './weather-view.mjs?v=optics-20261205';
// Restrained HDR highlight bloom. Base scene stays sharp; no depth blur or motion blur.
export function createCinematicRenderer(T,renderer){
 const supported=renderer.capabilities.isWebGL2&&renderer.extensions.has('EXT_color_buffer_float');
 if(!supported)return {render:(scene,camera)=>renderer.render(scene,camera),dispose(){}};
 const options={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true};
 const source=new T.WebGLRenderTarget(1,1,options),glow=new T.WebGLRenderTarget(1,1,{...options,depthBuffer:false});
 source.samples=Math.min(4,renderer.capabilities.maxSamples??0);
 const vertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const bright=new T.ShaderMaterial({toneMapped:false,depthTest:false,depthWrite:false,uniforms:{source:{value:source.texture},pixel:{value:new T.Vector2(1,1)}},vertexShader:vertex,fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform vec2 pixel;
 vec3 highlight(vec2 uv){vec3 c=texture2D(source,uv).rgb;float l=max(c.r,max(c.g,c.b));return c*max(0.,l-1.2)/max(.001,l);}
 void main(){vec3 c=highlight(vUv)*.20;for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 d=vec2(cos(a),sin(a))*pixel*5.;c+=highlight(vUv+d)*.06+highlight(vUv+d*2.5)*.04;}gl_FragColor=vec4(c,1.);}`});
 const finish=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{source:{value:source.texture},glow:{value:glow.texture},bloom:{value:.12},wetGlass:{value:0},clock:{value:0},wipe:{value:0},wiper:{value:0},aspect:{value:1}},vertexShader:vertex,fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform sampler2D glow;uniform float bloom;
 uniform float wetGlass;uniform float clock;uniform float wipe;uniform float wiper;uniform float aspect;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float blade(vec2 uv,float pivot){
   vec2 p=vec2((uv.x-pivot)*aspect,uv.y-.07);
   return (1.-smoothstep(.06,.38,abs(atan(p.x,max(.001,p.y))-wipe)))*step(.0,p.y)*(1.-smoothstep(.62,.75,length(p)));
 }
 vec2 refraction(vec2 uv){
   vec2 grid=uv*vec2(35.*aspect,35.);vec2 id=floor(grid);
   vec2 offset=vec2(hash(id),hash(id+7.))*.46-.23;
   vec2 p=fract(grid)-.5-offset;
   p.y+=(fract(clock*.18+hash(id+2.))-.5)*.36;
   float lens=(1.-smoothstep(.04,.32,length(p*vec2(1.35,.72))))*step(.30,hash(id+4.));
   float swept=max(blade(uv,.23),blade(uv,.66))*wiper;
   return p*lens*wetGlass*(1.-swept*.9)*vec2(.017/aspect,.017);
 }
 void main(){vec2 uv=vUv;
 if(wetGlass>0.)uv=clamp(uv+refraction(uv),vec2(.001),vec2(.999));
 vec3 color=texture2D(source,uv).rgb+texture2D(glow,uv).rgb*bloom;float vignette=1.-.10*pow(length((vUv-.5)*1.25),2.);gl_FragColor=vec4(color*vignette,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const plane=new T.PlaneGeometry(2,2),quad=new T.Mesh(plane,bright),passScene=new T.Scene(),camera=new T.Camera();passScene.add(quad);let width=0,height=0;
 return {render(scene,view,{rain=false,glass=null,night=false}={}){const size=renderer.getDrawingBufferSize(new T.Vector2());if(size.x!==width||size.y!==height){width=size.x;height=size.y;source.setSize(width,height);glow.setSize(Math.max(1,width>>1),Math.max(1,height>>1));bright.uniforms.pixel.value.set(1/width,1/height);}const old=renderer.getRenderTarget();renderer.setRenderTarget(source);renderer.render(scene,view);quad.material=bright;renderer.setRenderTarget(glow);renderer.render(passScene,camera);quad.material=finish;finish.uniforms.bloom.value=night?.24:rain?.16:.10;finish.uniforms.wetGlass.value=glass?(glass.severeRain?.94:.63):0;finish.uniforms.clock.value=glass?.time??0;finish.uniforms.wipe.value=glass?wiperAngle(glass.time,glass.wipers):0;finish.uniforms.wiper.value=glass?.wipers==='off'?0:1;finish.uniforms.aspect.value=width/Math.max(1,height);renderer.setRenderTarget(old);renderer.render(passScene,camera);},dispose(){source.dispose();glow.dispose();plane.dispose();bright.dispose();finish.dispose();}};
}
