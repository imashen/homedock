import type { GlassLayerProps, GlassOptics } from './liquid-glass'

export const GLASS_DOCK_PROPS: GlassLayerProps = {
  material: 'clear',
  tint: 0.18,
  blur: 2.5,
  swell: false,
  pull: false,
  optics: {
    frostMix: 0.78,
    saturation: 1.5,
    refraction: 0.92,
    dispersion: 0.1,
    rim: 0.85,
    caustic: 0.65,
    reflection: 0.6,
    inner: 0.35,
    borderColor: '#ffffff',
    borderAlpha: 0.48,
    borderWidth: 0.85,
    outlineColor: '#0f172a',
    outlineAlpha: 0.08,
    outlineWidth: 0.5,
    dark: {
      tintColor: '#141925',
      tint: 0.38,
      borderColor: '#ffffff',
      borderAlpha: 0.2,
      outlineColor: '#000000',
      outlineAlpha: 0.28,
    },
  },
}

export const GLASS_MENUBAR_PROPS: GlassLayerProps = {
  material: 'clear',
  tint: 0.26,
  blur: 8,
  except: '.mac-menubar',
  swell: false,
  pull: false,
  optics: {
    bendMode: 'radial',
    refraction: 0.12,
    bendDepth: 0.4,
    bendCurve: 12,
    frostMix: 0.88,
    saturation: 1.4,
    light: 0,
    cursorLight: false,
    shadow: 0,
    dispersion: 0,
    borderAlpha: 0,
    dark: {
      tintColor: '#0f131c',
      tint: 0.46,
      borderAlpha: 0,
    },
  },
}

export const GLASS_MOBILE_BAR_PROPS: GlassLayerProps = {
  material: 'clear',
  tint: 0.36,
  blur: 7,
  swell: false,
  pull: false,
  optics: {
    bendMode: 'radial',
    refraction: 0.65,
    bendDepth: 0.5,
    bendCurve: 12,
    frostMix: 0.86,
    saturation: 1.5,
    light: 0,
    cursorLight: false,
    shadow: 0,
    dispersion: 0,
    borderColor: '#ffffff',
    borderAlpha: 0.52,
    borderWidth: 0.85,
    outlineColor: '#0f172a',
    outlineAlpha: 0.08,
    outlineWidth: 0.5,
    dark: {
      tintColor: '#141925',
      tint: 0.54,
      borderColor: '#ffffff',
      borderAlpha: 0.2,
      outlineColor: '#000000',
      outlineAlpha: 0.3,
    },
  },
}

export const GLASS_WINDOW_OPTICS: GlassOptics = {
  borderColor: '#ffffff',
  borderAlpha: 0.54,
  borderWidth: 0.85,
  outlineColor: '#0f172a',
  outlineAlpha: 0.08,
  outlineWidth: 0.5,
  frostMix: 0.92,
  frostEdge: 1.08,
  bendDepth: 0.42,
  bendCurve: 14,
  saturation: 1.45,
  dark: {
    tintColor: '#141822',
    tint: 0.62,
    borderColor: '#ffffff',
    borderAlpha: 0.18,
    outlineColor: '#000000',
    outlineAlpha: 0.3,
  },
}

export const GLASS_TERMINAL_OPTICS: GlassOptics = {
  tintColor: '#11151e',
  borderColor: '#ffffff',
  borderAlpha: 0.16,
  borderWidth: 0.8,
  outlineColor: '#000000',
  outlineAlpha: 0.3,
  frostMix: 0.92,
  bendDepth: 0.42,
  bendCurve: 14,
  saturation: 1.35,
  dark: {
    tintColor: '#0d1018',
    tint: 0.74,
    borderColor: '#ffffff',
    borderAlpha: 0.18,
    outlineColor: '#000000',
    outlineAlpha: 0.35,
  },
}

export const GLASS_POPOVER_OPTICS: GlassOptics = {
  borderColor: '#ffffff',
  borderAlpha: 0.56,
  borderWidth: 0.85,
  outlineColor: '#0f172a',
  outlineAlpha: 0.09,
  outlineWidth: 0.5,
  frostMix: 0.9,
  frostEdge: 1.12,
  saturation: 1.5,
  bendDepth: 0.55,
  bendCurve: 13,
  dark: {
    tintColor: '#151924',
    tint: 0.62,
    borderColor: '#ffffff',
    borderAlpha: 0.2,
    outlineColor: '#000000',
    outlineAlpha: 0.32,
  },
}

export const GLASS_MOBILE_CARD_OPTICS: GlassOptics = {
  borderColor: '#ffffff',
  borderAlpha: 0.52,
  borderWidth: 0.8,
  outlineColor: '#0f172a',
  outlineAlpha: 0.07,
  outlineWidth: 0.5,
  frostMix: 0.9,
  saturation: 1.45,
  bendDepth: 0.5,
  bendCurve: 12,
  dark: {
    tintColor: '#151924',
    tint: 0.6,
    borderColor: '#ffffff',
    borderAlpha: 0.18,
    outlineColor: '#000000',
    outlineAlpha: 0.28,
  },
}

export function notifyGlassHosts() {
  if (typeof document === 'undefined') return
  const hosts = document.querySelectorAll('[data-glass-host]')
  for (const el of hosts) {
    el.dispatchEvent(new Event('glass-measure'))
  }
}
