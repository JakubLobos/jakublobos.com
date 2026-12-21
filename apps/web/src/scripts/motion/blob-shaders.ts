// GLSL for the blob: particles are splatted into a density buffer, blurred, then thresholded
// into a surface and lit by the density gradient. Densities are compared on the 0–255 scale the
// look was tuned on.

/** Particles in shape units (160 × 100, y down) to clip space. */
export const SPLAT_VERTEX = `#version 300 es
in vec2 a_pos;
uniform float u_size;
void main() {
  vec2 q = a_pos / vec2(160.0, 100.0) * 2.0 - 1.0;
  gl_Position = vec4(q.x, -q.y, 0.0, 1.0);
  gl_PointSize = u_size;
}`;

// The square sprite keeps its edge value into the corners, as a padded canvas gradient does.
export const SPLAT_FRAGMENT = `#version 300 es
precision mediump float;
out vec4 o;
void main() {
  float r = min(length(gl_PointCoord * 2.0 - 1.0), 1.0);
  o = vec4(0.3 * exp(-r * r * 2.9));
}`;

export const QUAD_VERTEX = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/** One direction of a Gaussian blur; u_step spaces 13 taps for sigma = 2.2 steps. */
export const BLUR_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_tex;
uniform vec2 u_step;
void main() {
  float sum = 0.0;
  float weight = 0.0;
  for (int i = -6; i <= 6; i++) {
    float k = exp(-float(i * i) / 9.68);
    sum += min(texture(u_tex, v_uv + u_step * float(i)).r, 1.0) * k;
    weight += k;
  }
  o = vec4(sum / weight);
}`;

const SURFACE = `
uniform sampler2D u_density;
uniform vec2 u_texel;
uniform vec4 u_fill;
uniform vec4 u_shade;
uniform vec4 u_lit;
uniform float u_rim;

float density(vec2 uv) { return texture(u_density, uv).r * 255.0; }

// Premultiplied colour of the surface at uv.
vec4 surface(vec2 uv) {
  float a = density(uv);
  float m = smoothstep(112.0, 168.0, a);
  if (m <= 0.0) return vec4(0.0);
  float gx = density(uv + vec2(u_texel.x, 0.0)) - density(uv - vec2(u_texel.x, 0.0));
  float gy = density(uv - vec2(0.0, u_texel.y)) - density(uv + vec2(0.0, u_texel.y));
  // Light from the top left: s > 0 faces away from it.
  float s = (gx * -0.55 + gy * -0.83) / 120.0;
  float dark = clamp(s, 0.0, 1.0);
  float lit = clamp(-s, 0.0, 1.0);
  vec4 c = u_fill + dark * (u_shade - u_fill) + lit * (u_lit - u_fill);
  float edge = 1.0 - min(1.0, (a - 112.0) / 143.0);
  float alpha = m * clamp(c.a + edge * u_rim, 0.0, 1.0);
  return vec4(c.rgb * alpha, alpha);
}`;

/** The surface's coverage only, at low resolution, as the source of the drop shadow. */
export const MASK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
${SURFACE}
void main() {
  o = vec4(surface(v_uv).a);
}`;

export const SHADE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 o;
uniform sampler2D u_shadow;
uniform vec2 u_shadowOffset;
uniform vec4 u_shadowColor;
${SURFACE}
void main() {
  vec4 c = surface(v_uv);
  float sa = texture(u_shadow, v_uv + u_shadowOffset).r * u_shadowColor.a;
  o = c + vec4(u_shadowColor.rgb * sa, sa) * (1.0 - c.a);
}`;
