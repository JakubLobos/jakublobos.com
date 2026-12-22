// The planet: one WebGL2 canvas and one texture upload per page. The canvas moves into whichever
// planet host is on screen (hero or footer), so both share the texture; hosts without it keep their
// static image. Draws on the shared frame loop only while a host is visible.
import {
  needsRedraw,
  parsePlacement,
  pickHost,
  PLANET_ASPECT,
  PLANET_LOOKS,
  PLANET_TEXTURE,
  planetAngle,
  planetBufferSize,
  type PlanetLook,
} from '../../lib/motion/planet.ts';
import { subscribe } from './frame-loop.ts';
import { PLANET_FRAGMENT, PLANET_UNIFORMS, PLANET_VERTEX } from './planet-shaders.ts';
import { createContext, createProgram, createQuad, type Program } from './webgl.ts';

const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');

/** Writes only on change: the loop runs every frame and a same-value write still invalidates. */
function flag(el: HTMLElement, name: string, on: boolean): void {
  if (el.hasAttribute(name) !== on) el.toggleAttribute(name, on);
}

interface Host {
  el: HTMLElement;
  look: PlanetLook;
  visible: boolean;
  area: number;
  /** Content-box width in CSS px, from the ResizeObserver; no layout reads in the loop. */
  width: number;
}

interface Gl {
  gl: WebGL2RenderingContext;
  program: Program;
  quad: WebGLVertexArrayObject;
  texture: WebGLTexture;
}

/** A normal-tone eager image is the same file the texture needs, so it is reused from cache. */
function textureSource(hosts: readonly HTMLElement[]): HTMLImageElement {
  const image = new Image();
  image.decoding = 'async';
  const eager = hosts
    .filter((el) => parsePlacement(el.dataset.planet) === 'hero')
    .map((el) => el.querySelector('img'))
    .find((img) => img?.loading === 'eager' && img.currentSrc !== '');
  const host = hosts[0];
  if (eager) {
    image.src = eager.currentSrc;
  } else if (host) {
    image.sizes = host.dataset.planetSizes ?? '100vw';
    image.srcset = host.dataset.planetTexture ?? '';
  }
  return image;
}

function setupGl(canvas: HTMLCanvasElement, image: HTMLImageElement): Gl {
  const gl = createContext(canvas);
  const program = createProgram(gl, 'planet', PLANET_VERTEX, PLANET_FRAGMENT, PLANET_UNIFORMS);
  const quad = createQuad(gl);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const u = program.uniforms;
  gl.useProgram(program.program);
  gl.uniform1i(u.u_tex ?? null, 0);
  gl.uniform1f(u.u_aspect ?? null, PLANET_ASPECT);
  gl.uniform2f(
    u.u_center ?? null,
    PLANET_TEXTURE.centerX / PLANET_TEXTURE.width,
    PLANET_TEXTURE.centerY / PLANET_TEXTURE.width,
  );
  gl.uniform1f(u.u_radius ?? null, PLANET_TEXTURE.radius / PLANET_TEXTURE.width);
  gl.bindVertexArray(quad);
  gl.disable(gl.BLEND);
  return { gl, program, quad, texture };
}

class PlanetEngine {
  private readonly canvas = document.createElement('canvas');
  private readonly hosts: Host[];
  private readonly image: HTMLImageElement;
  private gl: Gl | null = null;
  private active: Host | null = null;
  private off: (() => void) | null = null;
  /** The swing starts at rest, matching the static image it replaces. */
  private readonly start = performance.now();
  private lastAngle = 0;
  private dirty = true;

  constructor(hostEls: readonly HTMLElement[], image: HTMLImageElement) {
    this.image = image;
    this.hosts = hostEls.map((el) => ({
      el,
      look: PLANET_LOOKS[parsePlacement(el.dataset.planet)],
      visible: false,
      area: 0,
      width: 0,
    }));
    this.canvas.className = 'planet-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.gl = setupGl(this.canvas, image);
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.gl = null;
      this.sleep();
      this.release();
      for (const host of this.hosts) flag(host.el, 'data-planet-engine', false);
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      try {
        this.gl = setupGl(this.canvas, this.image);
      } catch {
        return;
      }
      this.dirty = true;
      this.resume();
    });
  }

  run(): void {
    const byEl = new Map(this.hosts.map((h) => [h.el, h]));
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const host = byEl.get(e.target as HTMLElement);
          if (!host) continue;
          host.visible = e.isIntersecting;
          host.area = e.intersectionRect.width * e.intersectionRect.height;
          // Off screen, the static image is not needed, and a lazy one is never downloaded.
          if (!host.visible) flag(host.el, 'data-planet-engine', true);
        }
        this.resume();
      },
      // Moves the canvas in a little before the host scrolls into view.
      { rootMargin: '15% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    const sized = new ResizeObserver((entries) => {
      for (const e of entries) {
        const host = byEl.get(e.target as HTMLElement);
        if (!host) continue;
        host.width = e.contentBoxSize[0]?.inlineSize ?? e.contentRect.width;
        if (host === this.active) this.dirty = true;
      }
      this.resume();
    });
    for (const host of this.hosts) {
      seen.observe(host.el);
      sized.observe(host.el);
    }
    reducedQuery.addEventListener('change', () => {
      this.dirty = true;
      this.resume();
    });
  }

  private resume(): void {
    if (this.gl) this.off ??= subscribe(this.tick);
  }

  private sleep(): void {
    this.off?.();
    this.off = null;
  }

  private release(): void {
    if (this.active) flag(this.active.el, 'data-planet-live', false);
    this.active = null;
    this.canvas.remove();
  }

  private readonly tick = (time: number): boolean => {
    const again = this.frame(time);
    // Unsubscribes, so the next resume() subscribes again.
    if (!again) this.sleep();
    return again;
  };

  private frame(time: number): boolean {
    const gl = this.gl;
    if (!gl) return false;
    const next = this.hosts[pickHost(this.hosts)] ?? null;
    if (next !== this.active) {
      this.release();
      if (!next) return false;
      this.active = next;
      next.el.append(this.canvas);
      this.dirty = true;
    }
    if (!next) return false;
    // A second planet on screen at once keeps its static image.
    for (const host of this.hosts) {
      flag(host.el, 'data-planet-engine', !(host.visible && host !== next));
    }

    const size = planetBufferSize(next.width, devicePixelRatio, this.image.naturalWidth);
    if (this.canvas.width !== size.width || this.canvas.height !== size.height) {
      this.canvas.width = size.width;
      this.canvas.height = size.height;
      this.dirty = true;
    }
    const still = reducedQuery.matches;
    const angle = still ? 0 : planetAngle((time - this.start) / 1000);
    if (this.dirty || needsRedraw(this.lastAngle, angle, size.width)) {
      this.draw(gl, next.look, angle, size.width, size.height);
      flag(next.el, 'data-planet-live', true);
    }
    return !still;
  }

  private draw(
    { gl, program }: Gl,
    look: PlanetLook,
    angle: number,
    width: number,
    height: number,
  ): void {
    const u = program.uniforms;
    gl.viewport(0, 0, width, height);
    gl.uniform1f(u.u_angle ?? null, angle);
    gl.uniform2f(u.u_fade ?? null, look.fade[0], look.fade[1]);
    gl.uniform3f(u.u_tone ?? null, look.tone[0], look.tone[1], look.tone[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.lastAngle = angle;
    this.dirty = false;
  }
}

let started = false;

/** Starts the planet once its texture has decoded; on any failure the static images stay. */
export async function startPlanets(): Promise<void> {
  if (started) return;
  started = true;
  const hosts = [...document.querySelectorAll<HTMLElement>('[data-planet]')];
  if (hosts.length === 0) return;
  const image = textureSource(hosts);
  try {
    await image.decode();
    new PlanetEngine(hosts, image).run();
  } catch {
    // No WebGL2, a failed shader or a failed download: the static images are the planet.
  }
}
