// Loads the field light off the critical path. Forced colours hide the light, so it never loads.
if (document.querySelector('[data-field-glow]') && !matchMedia('(forced-colors: active)').matches) {
  import('./field-glow.ts').catch(() => {
    // Without it the light stays centred in the field.
  });
}
