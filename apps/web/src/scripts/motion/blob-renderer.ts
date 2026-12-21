// Draws one particle blob into its canvas with WebGL2:
// splats → density (additive) → separable blur → coverage mask (¼ res) → blurred shadow →
// surface shading with the shadow underneath.
import type { BlobQuality } from '../../lib/blob/quality.ts';
import type { Rgba } from '../../lib/motion/css-color.ts';
import {
  BLUR_FRAGMENT,
  MASK_FRAGMENT,
  QUAD_VERTEX,
  SHADE_FRAGMENT,
  SPLAT_FRAGMENT,
  SPLAT_VERTEX,
} from './blob-shaders.ts';
import {
  createContext,
  createProgram,
  createQuad,
  createTarget,
  deleteTarget,
  pickTargetFormat,
  type Program,
  type Target,
  type TargetFormat,
} from './webgl.ts';

export interface BlobColors {
  fill: Rgba;
  shade: Rgba;
  lit: Rgba;
  rim: Rgba;
  shadow: Rgba;
}

const BUFFER_W = 640;
const BUFFER_H = 400;
const SPRITE_RADIUS = 13;
const BLUR_SIGMA = 2.2;
/** The drop shadow, as fractions of the buffer width: blur sigma and downward offset. */
const SHADOW_SIGMA = 0.015;
const SHADOW_OFFSET = 0.014;
const MASK_DIVISOR = 4;

interface Resources {
  splat: Program;
  blur: Program;
  mask: Program;
  shade: Program;
  quad: WebGLVertexArrayObject;
  points: WebGLVertexArrayObject;
  pointBuffer: WebGLBuffer;
  format: TargetFormat;
  density: [Target, Target];
  shadow: [Target, Target];
}

export class BlobRenderer {
  readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private res: Resources | null = null;
  private quality: BlobQuality;
  private colors: BlobColors | null = null;
  private readonly count: number;
  private readonly onLost: () => void;
  private readonly onRestored: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    count: number,
    quality: BlobQuality,
    events: { lost: () => void; restored: () => void },
  ) {
    this.canvas = canvas;
    this.count = count;
    this.quality = quality;
    this.onLost = events.lost;
    this.onRestored = events.restored;
    this.gl = createContext(canvas);
    this.res = this.build();
    canvas.addEventListener('webglcontextlost', this.lost);
    canvas.addEventListener('webglcontextrestored', this.restored);
  }

  get ready(): boolean {
    return this.res !== null;
  }

  get maxPixelRatio(): number {
    return this.quality.maxPixelRatio;
  }

  setQuality(quality: BlobQuality): void {
    if (quality.bufferScale === this.quality.bufferScale) {
      this.quality = quality;
      return;
    }
    this.quality = quality;
    if (this.res) this.allocateTargets(this.res);
  }

  setColors(colors: BlobColors): void {
    this.colors = colors;
  }

  /** Sizes the drawing buffer; returns whether it changed. */
  resize(cssWidth: number, cssHeight: number, devicePixelRatio: number): boolean {
    const ratio = Math.min(devicePixelRatio || 1, this.quality.maxPixelRatio);
    const w = Math.max(1, Math.round(cssWidth * ratio));
    const h = Math.max(1, Math.round(cssHeight * ratio));
    if (this.canvas.width === w && this.canvas.height === h) return false;
    this.canvas.width = w;
    this.canvas.height = h;
    return true;
  }

  render(positions: Float32Array): void {
    const { gl, res, colors } = this;
    if (!res || !colors || gl.isContextLost()) return;
    const [densA, densB] = res.density;
    const [shadowA, shadowB] = res.shadow;
    const scale = this.quality.bufferScale;

    // 1. Splats, summed.
    gl.bindFramebuffer(gl.FRAMEBUFFER, densA.framebuffer);
    gl.viewport(0, 0, densA.width, densA.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(res.splat.program);
    gl.uniform1f(
      res.splat.uniforms.u_size ?? null,
      Math.max(4, Math.round(SPRITE_RADIUS * scale)) * 2,
    );
    gl.bindVertexArray(res.points);
    gl.bindBuffer(gl.ARRAY_BUFFER, res.pointBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions, 0, this.count * 2);
    gl.drawArrays(gl.POINTS, 0, this.count);
    gl.disable(gl.BLEND);

    // 2. Density blur, A → B → A.
    gl.bindVertexArray(res.quad);
    const blurSigma = BLUR_SIGMA * scale;
    this.blur(res, densA, densB, blurSigma / BLUR_SIGMA / densA.width, 0);
    this.blur(res, densB, densA, 0, blurSigma / BLUR_SIGMA / densA.height);

    // 3. Coverage at ¼ resolution, blurred into the shadow.
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowA.framebuffer);
    gl.viewport(0, 0, shadowA.width, shadowA.height);
    this.useSurface(res.mask, densA, colors);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const shadowSigma = SHADOW_SIGMA * shadowA.width;
    this.blur(res, shadowA, shadowB, shadowSigma / BLUR_SIGMA / shadowA.width, 0);
    this.blur(res, shadowB, shadowA, 0, shadowSigma / BLUR_SIGMA / shadowA.height);

    // 4. The surface over its shadow, at canvas resolution.
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.useSurface(res.shade, densA, colors);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shadowA.texture);
    gl.uniform1i(res.shade.uniforms.u_shadow ?? null, 1);
    // Texture v runs up, so sampling above (+v) casts the shadow down.
    gl.uniform2f(
      res.shade.uniforms.u_shadowOffset ?? null,
      0,
      (SHADOW_OFFSET * BUFFER_W) / BUFFER_H,
    );
    const [sr, sg, sb, sa] = colors.shadow;
    gl.uniform4f(res.shade.uniforms.u_shadowColor ?? null, sr, sg, sb, sa);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindVertexArray(null);
  }

  private blur(res: Resources, from: Target, to: Target, dx: number, dy: number): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.framebuffer);
    gl.viewport(0, 0, to.width, to.height);
    gl.useProgram(res.blur.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, from.texture);
    gl.uniform1i(res.blur.uniforms.u_tex ?? null, 0);
    gl.uniform2f(res.blur.uniforms.u_step ?? null, dx, dy);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private useSurface(program: Program, density: Target, colors: BlobColors): void {
    const { gl } = this;
    const u = program.uniforms;
    gl.useProgram(program.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, density.texture);
    gl.uniform1i(u.u_density ?? null, 0);
    gl.uniform2f(u.u_texel ?? null, 1 / density.width, 1 / density.height);
    gl.uniform4f(u.u_fill ?? null, ...colors.fill);
    gl.uniform4f(u.u_shade ?? null, ...colors.shade);
    gl.uniform4f(u.u_lit ?? null, ...colors.lit);
    gl.uniform1f(u.u_rim ?? null, colors.rim[3]);
  }

  private build(): Resources {
    const { gl } = this;
    const surface = ['u_density', 'u_texel', 'u_fill', 'u_shade', 'u_lit', 'u_rim'];
    const splat = createProgram(gl, 'blob splat', SPLAT_VERTEX, SPLAT_FRAGMENT, ['u_size']);
    const blur = createProgram(gl, 'blob blur', QUAD_VERTEX, BLUR_FRAGMENT, ['u_tex', 'u_step']);
    const mask = createProgram(gl, 'blob mask', QUAD_VERTEX, MASK_FRAGMENT, surface);
    const shade = createProgram(gl, 'blob shade', QUAD_VERTEX, SHADE_FRAGMENT, [
      ...surface,
      'u_shadow',
      'u_shadowOffset',
      'u_shadowColor',
    ]);
    const quad = createQuad(gl);
    const points = gl.createVertexArray();
    gl.bindVertexArray(points);
    const pointBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pointBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.count * 2 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    const format = pickTargetFormat(gl);
    const res: Resources = {
      splat,
      blur,
      mask,
      shade,
      quad,
      points,
      pointBuffer,
      format,
      density: [createTarget(gl, 1, 1, format), createTarget(gl, 1, 1, format)],
      shadow: [createTarget(gl, 1, 1, format), createTarget(gl, 1, 1, format)],
    };
    this.allocateTargets(res);
    return res;
  }

  private allocateTargets(res: Resources): void {
    const { gl } = this;
    for (const t of [...res.density, ...res.shadow]) deleteTarget(gl, t);
    const w = Math.round(BUFFER_W * this.quality.bufferScale);
    const h = Math.round(BUFFER_H * this.quality.bufferScale);
    const mw = Math.max(1, Math.round(w / MASK_DIVISOR));
    const mh = Math.max(1, Math.round(h / MASK_DIVISOR));
    res.density = [createTarget(gl, w, h, res.format), createTarget(gl, w, h, res.format)];
    res.shadow = [createTarget(gl, mw, mh, res.format), createTarget(gl, mw, mh, res.format)];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private readonly lost = (event: Event): void => {
    // Without preventDefault the browser never offers the context back.
    event.preventDefault();
    this.res = null;
    this.onLost();
  };

  private readonly restored = (): void => {
    try {
      this.res = this.build();
      this.onRestored();
    } catch {
      this.res = null;
    }
  };
}
