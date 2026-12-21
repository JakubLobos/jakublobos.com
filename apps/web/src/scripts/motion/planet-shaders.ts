// The prototype's sphere warp, ported to GLSL ES 3.0. The light map is the texture's own top
// mip levels, a blur close to the prototype's box-blurred 113 x 69 copy, so nothing runs per pixel
// in JavaScript.

export const PLANET_VERTEX = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

export const PLANET_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;
uniform sampler2D u_tex;
uniform float u_aspect;
uniform vec2 u_center;
uniform float u_radius;
uniform float u_angle;
uniform vec2 u_fade;
uniform vec3 u_tone;

const float HALF_PI = 1.5707963;
const float PI = 3.1415927;
const float LIGHT_LOD = 7.5;

vec3 light(vec2 uv) {
  vec4 s = textureLod(u_tex, uv, LIGHT_LOD);
  return s.rgb * s.a;
}

void main() {
  // Derivatives of the unwarped uv pick the mip level, so the warp's fold adds no seam.
  vec2 gx = dFdx(v_uv), gy = dFdy(v_uv);
  vec4 o = textureGrad(u_tex, v_uv, gx, gy);
  vec2 d = (vec2(v_uv.x, v_uv.y * u_aspect) - u_center) / u_radius;
  float r = length(d);
  if (r < 1.0) {
    float cl = sqrt(max(1.0 - d.y * d.y, 1e-4));
    float lon = asin(clamp(d.x / cl, -1.0, 1.0)) - u_angle;
    if (lon > HALF_PI) lon = PI - lon;
    if (lon < -HALF_PI) lon = -PI - lon;
    vec2 sp = u_center + u_radius * vec2(sin(lon) * cl, d.y);
    vec2 su = vec2(sp.x, sp.y / u_aspect);
    vec4 w = textureGrad(u_tex, su, gx, gy);
    // Keeps the light where it was while the surface turns under it.
    vec3 ratio = clamp((light(v_uv) + 0.02) / (light(su) + 0.02), 0.6, 1.6);
    w.rgb = clamp(w.rgb * ratio, 0.0, 1.0);
    o = mix(o, vec4(w.rgb, o.a), 1.0 - smoothstep(0.93, 0.995, r));
  }
  // CSS brightness(), saturate() and contrast(), in that order.
  vec3 c = o.rgb * u_tone.x;
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, u_tone.y);
  c = clamp((c - 0.5) * u_tone.z + 0.5, 0.0, 1.0);
  float a = o.a * (1.0 - clamp((v_uv.y - u_fade.x) / (u_fade.y - u_fade.x), 0.0, 1.0));
  outColor = vec4(c * a, a);
}`;

export const PLANET_UNIFORMS = [
  'u_tex',
  'u_aspect',
  'u_center',
  'u_radius',
  'u_angle',
  'u_fade',
  'u_tone',
] as const;
