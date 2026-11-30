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
 const finish=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{source:{value:source.texture},glow:{value:glow.texture},bloom:{value:.12}},vertexShader:vertex,fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform sampler2D glow;uniform float bloom;
 void main(){vec3 color=texture2D(source,vUv).rgb+texture2D(glow,vUv).rgb*bloom;float vignette=1.-.10*pow(length((vUv-.5)*1.25),2.);gl_FragColor=vec4(color*vignette,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const plane=new T.PlaneGeometry(2,2),quad=new T.Mesh(plane,bright),passScene=new T.Scene(),camera=new T.Camera();passScene.add(quad);let width=0,height=0;
 return {render(scene,view,{rain=false}={}){const size=renderer.getDrawingBufferSize(new T.Vector2());if(size.x!==width||size.y!==height){width=size.x;height=size.y;source.setSize(width,height);glow.setSize(Math.max(1,width>>1),Math.max(1,height>>1));bright.uniforms.pixel.value.set(1/width,1/height);}const old=renderer.getRenderTarget();renderer.setRenderTarget(source);renderer.render(scene,view);quad.material=bright;renderer.setRenderTarget(glow);renderer.render(passScene,camera);quad.material=finish;finish.uniforms.bloom.value=rain?.18:.10;renderer.setRenderTarget(old);renderer.render(passScene,camera);},dispose(){source.dispose();glow.dispose();plane.dispose();bright.dispose();finish.dispose();}};
}
