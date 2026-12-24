/**
 * Dedicated Custom GLSL Clay Shader (`THREE.ShaderMaterial`) for Vietnamese Rice-Dough Tò He.
 *
 * Single-pass fragment shader featuring:
 *  - Seamless 3D domain-warped botanical pigment marbling (zero UV seams) driven by
 *    `dna.p1`, `dna.p2`, unclamped `dna.mix`, `dna.seed`, and Phase 1 `swirlAngle`.
 *  - Procedural 3D rice-flour micro-grain & hand-kneaded derivative bump + spatial roughness.
 *  - Oren-Nayar diffuse with pigment `shadowHex`-tinted terminator depth.
 *  - Per-vertex `aThickness`-weighted subsurface scattering tinted by `shadowHex` & `rimHex`.
 *  - Dual-lobe GGX specular + clearcoat responding to `glaze` toggle.
 *  - Procedural studio softbox + gradient environment reflection lookup updated by `applyAtmosphere`.
 *  - Full Three.js `PCFSoftShadowMap`, directional/hemisphere/point lights, `ACESFilmicToneMapping`,
 *    and `SRGBColorSpace` output integration.
 */
import * as THREE from 'three';
import type { FestivalTimeOfDay } from '@/game/engine/craftLoopEngine';
import type { StudioFinishId } from '@/studio/studioEconomy';

export interface ClayFinishProfile {
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  glazeAmount: number;
  finishTint: string;
  finishSheen: number;
}

/**
 * Resolve physically-motivated shader parameters for matte rice dough,
 * standard glaze, or unlockable Studio Finishes (`lotus_glaze`, `festival_gold`).
 */
export function getClayFinishProfile(
  glaze: boolean,
  activeFinish?: StudioFinishId | null,
): ClayFinishProfile {
  if (activeFinish === 'lotus_glaze') {
    return {
      roughness: 0.19,
      clearcoat: 0.98,
      clearcoatRoughness: 0.055,
      glazeAmount: 1.0,
      finishTint: '#D8FFF0',
      finishSheen: 0.32,
    };
  }
  if (activeFinish === 'festival_gold') {
    return {
      roughness: 0.21,
      clearcoat: 0.94,
      clearcoatRoughness: 0.075,
      glazeAmount: 1.0,
      finishTint: '#FFD264',
      finishSheen: 0.48,
    };
  }
  if (activeFinish === 'celadon_porcelain') {
    return {
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.045,
      glazeAmount: 1.0,
      finishTint: '#C8F2DA',
      finishSheen: 0.38,
    };
  }
  if (activeFinish === 'lacquer_vermilion') {
    return {
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.035,
      glazeAmount: 1.0,
      finishTint: '#FFB074',
      finishSheen: 0.56,
    };
  }
  if (glaze) {
    return {
      roughness: 0.24,
      clearcoat: 0.86,
      clearcoatRoughness: 0.09,
      glazeAmount: 1.0,
      finishTint: '#FFFFFF',
      finishSheen: 0.0,
    };
  }
  return {
    roughness: 0.50,
    clearcoat: 0.16,
    clearcoatRoughness: 0.38,
    glazeAmount: 0.0,
    finishTint: '#FFFFFF',
    finishSheen: 0.0,
  };
}

export interface StudioEnvParams {
  skyColor: string;
  horizonColor: string;
  groundColor: string;
  keyColor: string;
  keyDir: readonly [number, number, number];
  rimColor: string;
  rimDir: readonly [number, number, number];
  envIntensity: number;
  sssWarmth: number;
}

export function getStudioEnvParams(timeOfDay: FestivalTimeOfDay): StudioEnvParams {
  if (timeOfDay === 'golden') {
    return {
      skyColor: '#FFC980',
      horizonColor: '#D98B4A',
      groundColor: '#4A2812',
      keyColor: '#FFC470',
      keyDir: [-0.64, 0.56, 0.52],
      rimColor: '#FFD68A',
      rimDir: [0.16, 0.60, -0.78],
      envIntensity: 0.84,
      sssWarmth: 1.32,
    };
  }
  if (timeOfDay === 'lantern') {
    return {
      skyColor: '#3B4882',
      horizonColor: '#693B32',
      groundColor: '#2B180E',
      keyColor: '#FFB85E',
      keyDir: [-0.42, 0.68, 0.60],
      rimColor: '#FFA94D',
      rimDir: [0.18, 0.56, -0.81],
      envIntensity: 0.76,
      sssWarmth: 1.48,
    };
  }
  // Default: 'morning' — crisp warm studio softbox against grounded umber bounce
  return {
    skyColor: '#FFF6E3',
    horizonColor: '#D9BC90',
    groundColor: '#5B3A1E',
    keyColor: '#FFF3DA',
    keyDir: [-0.48, 0.72, 0.50],
    rimColor: '#FFE5B2',
    rimDir: [0.14, 0.62, -0.77],
    envIntensity: 0.78,
    sssWarmth: 1.0,
  };
}

export interface ClayShaderOptions {
  swatchColor: THREE.ColorRepresentation;
  colorA: THREE.ColorRepresentation;
  colorB: THREE.ColorRepresentation;
  blendColor: THREE.ColorRepresentation;
  shadowColor: THREE.ColorRepresentation;
  rimColor: THREE.ColorRepresentation;
  mixRatio: number;
  seed: number;
  marbleStrength: number;
  roughness: number;
  glaze: boolean;
  activeFinish?: StudioFinishId | null;
  timeOfDay?: FestivalTimeOfDay;
  swirlAngle?: number;
}

const CLAY_VERTEX_SHADER = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>

attribute float aThickness;

varying float vThickness;
varying vec3 vClayPos;
varying vec3 vNormalView;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vViewPosition;
#ifdef USE_COLOR
varying vec3 vColor;
#endif

void main() {
  vThickness = clamp(aThickness, 0.05, 1.0);
  vClayPos = position;
  #ifdef USE_COLOR
  vColor = color;
  #endif

  vec3 objectNormal = normalize(normal);
  vec3 transformedNormal = normalize(normalMatrix * objectNormal);
  vNormalView = transformedNormal;
  vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);

  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPosition.xyz;
  vec4 mvPosition = viewMatrix * worldPosition;
  vViewPosition = -mvPosition.xyz;

  #define HAS_NORMAL
  #include <shadowmap_vertex>

  gl_Position = projectionMatrix * mvPosition;
}
`;

const CLAY_FRAGMENT_SHADER = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>

uniform vec3 uSwatchColor;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uBlendColor;
uniform vec3 uShadowColor;
uniform vec3 uRimColor;
uniform float uMix;
uniform float uSeed;
uniform float uSwirlAngle;
uniform float uMarbleStrength;
uniform float uRoughness;
uniform float uClearcoat;
uniform float uClearcoatRoughness;
uniform float uGlaze;
uniform vec3 uFinishTint;
uniform float uFinishSheen;
uniform float uOpacity;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;

// Procedural studio environment uniforms updated by applyAtmosphere
uniform vec3 uEnvSkyColor;
uniform vec3 uEnvHorizonColor;
uniform vec3 uEnvGroundColor;
uniform vec3 uEnvKeyColor;
uniform vec3 uEnvKeyDir;
uniform vec3 uEnvRimColor;
uniform vec3 uEnvRimDir;
uniform float uEnvIntensity;
uniform float uSssWarmth;

varying float vThickness;
varying vec3 vClayPos;
varying vec3 vNormalView;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;
varying vec3 vViewPosition;
#ifdef USE_COLOR
varying vec3 vColor;
#endif

// --- Fast deterministic 3D value noise & FBM for UV-free marbling and rice-flour grain ---
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3D(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  vec3 u = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

  float nx00 = mix(n000, n100, u.x);
  float nx10 = mix(n010, n110, u.x);
  float nx01 = mix(n001, n101, u.x);
  float nx11 = mix(n011, n111, u.x);

  float nxy0 = mix(nx00, nx10, u.y);
  float nxy1 = mix(nx01, nx11, u.y);

  return mix(nxy0, nxy1, u.z);
}

float fbm3D(vec3 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 3; i++) {
    v += a * noise3D(p);
    p = p * 2.03 + vec3(13.1, 7.7, 5.3);
    a *= 0.48;
  }
  return v;
}

// --- Oren-Nayar diffuse BRDF (soft powdery rice-dough falloff) ---
float orenNayarDiffuse(vec3 N, vec3 L, vec3 V, float roughness) {
  float NdotL = max(dot(N, L), 0.0);
  if (NdotL <= 0.0) return 0.0;
  float NdotV = max(dot(N, V), 0.001);
  float sigma2 = roughness * roughness;
  float A = 1.0 - 0.5 * (sigma2 / (sigma2 + 0.33));
  float B = 0.45 * (sigma2 / (sigma2 + 0.09));

  vec3 Lperp = L - N * NdotL;
  vec3 Vperp = V - N * NdotV;
  float lenL = length(Lperp);
  float lenV = length(Vperp);
  float cosPhi = (lenL > 0.001 && lenV > 0.001) ? max(0.0, dot(Lperp, Vperp) / (lenL * lenV)) : 0.0;

  float sinAlpha = sqrt(max(0.0, 1.0 - min(NdotL, NdotV) * min(NdotL, NdotV)));
  float tanBeta = sqrt(max(0.0, 1.0 - max(NdotL, NdotV) * max(NdotL, NdotV))) / max(max(NdotL, NdotV), 0.001);

  return NdotL * (A + B * cosPhi * sinAlpha * tanBeta);
}

// --- GGX microfacet specular term ---
float ggxSpecular(vec3 N, vec3 L, vec3 V, float roughness, float f0) {
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  if (NdotL <= 0.0) return 0.0;

  vec3 H = normalize(L + V);
  float NdotH = max(dot(N, H), 0.0);
  float VdotH = max(dot(V, H), 0.0);

  float a = max(0.04, roughness * roughness);
  float a2 = a * a;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / max(PI * denom * denom, 0.0001);

  float k = (roughness + 1.0) * (roughness + 1.0) * 0.125;
  float Gv = NdotV / (NdotV * (1.0 - k) + k);
  float Gl = NdotL / (NdotL * (1.0 - k) + k);
  float G = Gv * Gl;

  float F = f0 + (1.0 - f0) * pow(1.0 - VdotH, 5.0);
  return (D * G * F) / max(4.0 * NdotV * NdotL, 0.001) * NdotL;
}

// --- Procedural studio softbox + hemisphere environment lookup ---
vec3 sampleStudioEnv(vec3 R, float roughness) {
  vec3 dir = normalize(R);
  float up = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 grad = dir.y >= 0.0
    ? mix(uEnvHorizonColor, uEnvSkyColor, pow(clamp(dir.y, 0.0, 1.0), 0.65))
    : mix(uEnvHorizonColor, uEnvGroundColor, pow(clamp(-dir.y, 0.0, 1.0), 0.75));

  // Overhead studio softbox key & back rim softbox, blurred cleanly by roughness
  float keyFocus = mix(34.0, 3.6, roughness);
  float rimFocus = mix(22.0, 2.8, roughness);
  float keyBox = pow(max(dot(dir, normalize(uEnvKeyDir)), 0.0), keyFocus);
  float rimBox = pow(max(dot(dir, normalize(uEnvRimDir)), 0.0), rimFocus);
  float topStrip = smoothstep(0.35, 0.92, up) * mix(0.34, 0.11, roughness);

  return (grad + uEnvKeyColor * keyBox * mix(1.52, 0.44, roughness)
        + uEnvRimColor * rimBox * mix(1.04, 0.30, roughness)
        + uEnvSkyColor * topStrip) * uEnvIntensity;
}

void main() {
  vec3 Ngeom = normalize(gl_FrontFacing ? vNormalView : -vNormalView);
  vec3 V = normalize(vViewPosition);

  // 1. Seeded 3D domain-warped pigment marbling (zero UV seams)
  vec3 seedOff = vec3(
    fract(uSeed * 0.0001031),
    fract(uSeed * 0.00011369),
    fract(uSeed * 0.00013787)
  ) * 23.0;

  vec3 mp = vClayPos * 2.55;
  if (abs(uSwirlAngle) > 0.001) {
    float rad = length(mp.xz);
    float ang = uSwirlAngle * (1.35 - clamp(rad * 0.28, 0.0, 0.85));
    float ca = cos(ang);
    float sa = sin(ang);
    mp.xz = mat2(ca, -sa, sa, ca) * mp.xz;
  }

  vec3 warp = vec3(
    fbm3D(mp + seedOff),
    fbm3D(mp + seedOff + vec3(5.2, 1.3, 2.8)),
    fbm3D(mp + seedOff + vec3(1.7, 9.2, 4.1))
  );
  float warpScale = mix(2.3, 4.6, clamp(uMix, 0.0, 1.0));
  float veinSignal = sin(
    dot(mp, vec3(1.75, 2.35, 1.45)) + warpScale * (warp.x * 2.0 + warp.y * 1.35 - warp.z * 1.15)
  );
  float band = 0.5 + 0.5 * veinSignal;

  float edgeSoft = mix(0.20, 0.46, clamp(uMix, 0.0, 1.0));
  float ribbonT = smoothstep(0.5 - edgeSoft, 0.5 + edgeSoft, band);
  vec3 marbledRaw = mix(uColorA, uColorB, ribbonT);
  float unifyT = smoothstep(0.0, 1.0, clamp(uMix, 0.0, 1.0)) * 0.80;
  vec3 marbledPrimary = mix(marbledRaw, uBlendColor, unifyT);
  // Subtle artisanal tonal depth from second warp channel
  marbledPrimary *= (0.95 + 0.10 * warp.z);

  vec3 baseAlbedo = mix(uSwatchColor, marbledPrimary, uMarbleStrength);
  // Keep subtle handmade organic variation even on solid secondary clay swatches
  baseAlbedo *= mix(1.0, 0.94 + 0.12 * warp.x, 1.0 - uMarbleStrength * 0.65);

  // Subtle botanical pigment richness boost (avoids chalky pastel washout while preserving warm creams)
  float baseLuma = dot(baseAlbedo, vec3(0.2126, 0.7152, 0.0722));
  float chroma = length(baseAlbedo - vec3(baseLuma));
  float satBoost = mix(1.0, 1.22, smoothstep(0.03, 0.22, chroma));
  baseAlbedo = clamp(mix(vec3(baseLuma), baseAlbedo, satBoost), vec3(0.0), vec3(1.0));
  baseAlbedo = pow(max(baseAlbedo, vec3(0.0001)), vec3(mix(1.04, 1.12, smoothstep(0.02, 0.30, chroma))));

  // 2. Procedural 3D rice-flour micro-grain & subtle hand-smoothed normal perturbation (UV-free)
  float kneadWave = fbm3D(vClayPos * 4.5 + seedOff * 0.5);
  float flourGrain = noise3D(vClayPos * 36.0 + seedOff * 1.3);
  float microHeight = kneadWave * 0.0072 + flourGrain * 0.0020;

  // Screen-space derivative tangent-plane normal perturbation + tactile cavity accent
  vec3 dPosX = dFdx(vViewPosition);
  vec3 dPosY = dFdy(vViewPosition);
  float dHx = dFdx(microHeight);
  float dHy = dFdy(microHeight);
  vec3 r1 = cross(dPosY, Ngeom);
  vec3 r2 = cross(Ngeom, dPosX);
  float det = dot(dPosX, r1);
  vec3 N = Ngeom;
  if (abs(det) > 1e-6) {
    vec3 surfGrad = sign(det) * (dHx * r1 + dHy * r2);
    float bumpStrength = mix(0.26, 0.11, uGlaze);
    N = normalize(abs(det) * Ngeom - surfGrad * bumpStrength);
  }

  // Screen-space curvature cavity darkening tinted toward pigment shadowHex (sharpens lotus petals & grooves)
  vec3 dNx = dFdx(Ngeom);
  vec3 dNy = dFdy(Ngeom);
  float curvatureMag = clamp(length(dNx) + length(dNy), 0.0, 0.72);
  float cavityWeight = smoothstep(0.035, 0.42, curvatureMag) * 0.24;
  float cavityShade = 1.0 - cavityWeight * 0.35;
  vec3 cavityTint = mix(vec3(1.0), 0.42 + 0.58 * uShadowColor, cavityWeight);

  // Sparse fine rice-flour glint only on unglazed dough (no milky white veil)
  float flourSpeck = smoothstep(0.86, 0.98, flourGrain) * mix(0.024, 0.006, uGlaze);
  baseAlbedo = mix(baseAlbedo, vec3(0.97, 0.92, 0.84), flourSpeck) * cavityTint * cavityShade;
  #ifdef USE_COLOR
  baseAlbedo *= vColor;
  #endif

  // Spatially varying roughness (velvety rice-flour patches vs thumb-smoothed satin clay)
  float roughVar = (kneadWave - 0.5) * 0.14 + (flourGrain - 0.5) * 0.08;
  float roughness = clamp(uRoughness + roughVar, 0.10, 0.86);
  float clearcoatRough = clamp(uClearcoatRoughness + (kneadWave - 0.5) * 0.045, 0.03, 0.58);

  // 3. Thickness-weighted Subsurface Scattering parameters
  float thinness = clamp(1.0 - vThickness, 0.0, 1.0);
  float sssMask = pow(thinness, 1.28);
  // Blend pigment shadowHex & rimHex so warm botanical pigments glow organically
  vec3 sssTint = mix(uShadowColor, uRimColor, 0.68);
  // Also harmonize sssTint gently with non-primary clay swatches (cream, jade, crimson, etc.)
  vec3 swatchSssTint = mix(baseAlbedo * 0.90 + vec3(0.16, 0.07, 0.03), sssTint, max(uMarbleStrength, 0.40));

  // 4. Accumulate Direct + Subsurface Lighting from Three.js Lights & PCF shadows
  vec3 diffuseAccum = vec3(0.0);
  vec3 specAccum = vec3(0.0);
  vec3 sssAccum = vec3(0.0);

  #if NUM_DIR_LIGHTS > 0
    IncidentLight directLight;
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
      {
        getDirectionalLightInfo(directionalLights[i], directLight);
        float shadow = 1.0;
        #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
          DirectionalLightShadow dirShadow = directionalLightShadows[i];
          shadow = receiveShadow
            ? getShadow(
                directionalShadowMap[i],
                dirShadow.shadowMapSize,
                dirShadow.shadowIntensity,
                dirShadow.shadowBias,
                dirShadow.shadowRadius,
                vDirectionalShadowCoord[i]
              )
            : 1.0;
        #endif

        vec3 L = normalize(directLight.direction);
        float diff = orenNayarDiffuse(N, L, V, roughness);
        float ndlRaw = dot(N, L);
        // Deepen Oren-Nayar terminator & cast shadows with saturated pigment shadowHex instead of chalky gray
        float terminatorBand = 1.0 - smoothstep(-0.08, 0.46, ndlRaw);
        float shadowTintFactor = clamp((1.0 - shadow) * 0.62 + terminatorBand * 0.44, 0.0, 0.85);
        vec3 shadowedAlbedo = mix(baseAlbedo, baseAlbedo * (0.28 + 0.72 * uShadowColor), shadowTintFactor);
        diffuseAccum += directLight.color * shadowedAlbedo * (diff / PI) * mix(0.14, 1.0, shadow);

        // Dual-lobe specular: satin rice-dough highlight + crisp lacquer clearcoat glaze
        float baseSpec = ggxSpecular(N, L, V, roughness, 0.045);
        float coatSpec = ggxSpecular(Ngeom, L, V, clearcoatRough, 0.045) * uClearcoat;
        specAccum += directLight.color * (baseSpec * 0.68 + coatSpec * 1.42) * shadow;

        // Thickness-weighted back-lit & wrap subsurface scattering
        vec3 H_sss = normalize(L + N * 0.38);
        float backScatter = pow(clamp(dot(V, -H_sss), 0.0, 1.0), 3.1);
        float wrapScatter = clamp((ndlRaw + 0.46) / 1.46, 0.0, 1.0);
        // Thin petals/fins transmit saturated warm light even across self-shadowed silhouettes
        float sssShadow = mix(0.42, 1.0, shadow);
        sssAccum += directLight.color * swatchSssTint * sssMask * uSssWarmth
          * (backScatter * 1.05 * mix(0.72, 1.0, shadow) + wrapScatter * 0.22 * sssShadow);
      }
    }
    #pragma unroll_loop_end
  #endif

  #if NUM_POINT_LIGHTS > 0
    IncidentLight pointLight;
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) {
      {
        getPointLightInfo(pointLights[i], -vViewPosition, pointLight);
        if (pointLight.visible) {
          vec3 L = normalize(pointLight.direction);
          float diff = orenNayarDiffuse(N, L, V, roughness);
          diffuseAccum += pointLight.color * baseAlbedo * (diff / PI);

          float baseSpec = ggxSpecular(N, L, V, roughness, 0.045);
          float coatSpec = ggxSpecular(Ngeom, L, V, clearcoatRough, 0.045) * uClearcoat;
          specAccum += pointLight.color * (baseSpec * 0.60 + coatSpec * 1.24);

          vec3 H_sss = normalize(L + N * 0.42);
          float backScatter = pow(clamp(dot(V, -H_sss), 0.0, 1.0), 2.8);
          float wrapScatter = clamp((dot(N, L) + 0.48) / 1.48, 0.0, 1.0);
          sssAccum += pointLight.color * swatchSssTint * sssMask * uSssWarmth
            * (backScatter * 1.08 + wrapScatter * 0.24);
        }
      }
    }
    #pragma unroll_loop_end
  #endif

  // 5. Indirect Hemisphere + Ambient Irradiance (disciplined so crevices stay richly shaded)
  vec3 irradiance = getAmbientLightIrradiance(ambientLightColor);
  #if NUM_HEMI_LIGHTS > 0
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_HEMI_LIGHTS; i++) {
      irradiance += getHemisphereLightIrradiance(hemisphereLights[i], N);
    }
    #pragma unroll_loop_end
  #endif
  // Subtle pigment-tinted crevice ambient bounce keeps thin edges luminous without flattening shadows
  vec3 indirectAlbedo = mix(baseAlbedo, baseAlbedo * (0.45 + 0.55 * uShadowColor), cavityWeight * 0.85);
  vec3 indirectDiffuse = (irradiance / PI) * indirectAlbedo * 0.82
    + (irradiance / PI) * swatchSssTint * sssMask * 0.20 * uSssWarmth;

  // 6. Procedural Studio Environment Reflections (base satin + crisp clearcoat glaze)
  vec3 Nworld = normalize(gl_FrontFacing ? vWorldNormal : -vWorldNormal);
  vec3 Vworld = normalize(cameraPosition - vWorldPos);
  vec3 Rworld = reflect(-Vworld, Nworld);

  float NdotV = max(dot(N, V), 0.0);
  float fresnelBase = 0.04 + 0.96 * pow(1.0 - NdotV, 5.0);
  float fresnelCoat = 0.04 + 0.96 * pow(1.0 - max(dot(Ngeom, V), 0.0), 5.0);

  vec3 envBase = sampleStudioEnv(Rworld, roughness) * fresnelBase * mix(0.26, 0.52, uGlaze);
  vec3 envCoat = sampleStudioEnv(Rworld, clearcoatRough) * fresnelCoat * uClearcoat * 1.08 * mix(vec3(1.0), uFinishTint, uFinishSheen);

  // Tight warm grazing silhouette sheen + studio finish shimmer + thin-edge translucent rim glow
  float grazing = pow(1.0 - NdotV, 3.6);
  vec3 doughSheen = mix(vec3(1.0, 0.95, 0.86), uEnvRimColor, 0.58) * grazing * mix(0.095, 0.048, uGlaze);
  vec3 finishShimmer = uFinishTint * uFinishSheen * (grazing * 0.42 + fresnelCoat * 0.22);
  vec3 rimTranslucency = swatchSssTint * uEnvRimColor * grazing * sssMask * 0.48 * uSssWarmth;

  vec3 totalColor = diffuseAccum + indirectDiffuse + specAccum + sssAccum
    + envBase + envCoat + doughSheen + finishShimmer + rimTranslucency
    + uEmissive * uEmissiveIntensity;

  gl_FragColor = vec4(totalColor, uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function isClayShaderMaterial(mat: THREE.Material | null | undefined): mat is THREE.ShaderMaterial {
  return Boolean(mat && mat.userData?.isClayShader);
}

export function updateClayMaterialAtmosphere(
  mat: THREE.ShaderMaterial,
  timeOfDay: FestivalTimeOfDay,
): void {
  const env = getStudioEnvParams(timeOfDay);
  const u = mat.uniforms;
  if (!u || !u.uEnvSkyColor) return;
  (u.uEnvSkyColor.value as THREE.Color).set(env.skyColor);
  (u.uEnvHorizonColor.value as THREE.Color).set(env.horizonColor);
  (u.uEnvGroundColor.value as THREE.Color).set(env.groundColor);
  (u.uEnvKeyColor.value as THREE.Color).set(env.keyColor);
  (u.uEnvKeyDir.value as THREE.Vector3).set(env.keyDir[0], env.keyDir[1], env.keyDir[2]).normalize();
  (u.uEnvRimColor.value as THREE.Color).set(env.rimColor);
  (u.uEnvRimDir.value as THREE.Vector3).set(env.rimDir[0], env.rimDir[1], env.rimDir[2]).normalize();
  u.uEnvIntensity.value = env.envIntensity;
  u.uSssWarmth.value = env.sssWarmth;
}

export function createClayShaderMaterial(opts: ClayShaderOptions): THREE.ShaderMaterial {
  const env = getStudioEnvParams(opts.timeOfDay ?? 'morning');
  const finish = getClayFinishProfile(opts.glaze, opts.activeFinish);

  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.lights,
    {
      uSwatchColor: { value: new THREE.Color(opts.swatchColor) },
      uColorA: { value: new THREE.Color(opts.colorA) },
      uColorB: { value: new THREE.Color(opts.colorB) },
      uBlendColor: { value: new THREE.Color(opts.blendColor) },
      uShadowColor: { value: new THREE.Color(opts.shadowColor) },
      uRimColor: { value: new THREE.Color(opts.rimColor) },
      uMix: { value: Math.max(0, Math.min(1, opts.mixRatio)) },
      uSeed: { value: opts.seed >>> 0 },
      uSwirlAngle: { value: opts.swirlAngle ?? 0 },
      uMarbleStrength: { value: opts.marbleStrength },
      uRoughness: { value: Math.max(0.14, Math.min(0.85, opts.roughness)) },
      uClearcoat: { value: finish.clearcoat },
      uClearcoatRoughness: { value: finish.clearcoatRoughness },
      uGlaze: { value: finish.glazeAmount },
      uFinishTint: { value: new THREE.Color(finish.finishTint) },
      uFinishSheen: { value: finish.finishSheen },
      uOpacity: { value: 1.0 },
      uEmissive: { value: new THREE.Color('#000000') },
      uEmissiveIntensity: { value: 0.0 },
      uEnvSkyColor: { value: new THREE.Color(env.skyColor) },
      uEnvHorizonColor: { value: new THREE.Color(env.horizonColor) },
      uEnvGroundColor: { value: new THREE.Color(env.groundColor) },
      uEnvKeyColor: { value: new THREE.Color(env.keyColor) },
      uEnvKeyDir: { value: new THREE.Vector3(...env.keyDir).normalize() },
      uEnvRimColor: { value: new THREE.Color(env.rimColor) },
      uEnvRimDir: { value: new THREE.Vector3(...env.rimDir).normalize() },
      uEnvIntensity: { value: env.envIntensity },
      uSssWarmth: { value: env.sssWarmth },
    },
  ]);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: CLAY_VERTEX_SHADER,
    fragmentShader: CLAY_FRAGMENT_SHADER,
    lights: true,
    toneMapped: true,
    transparent: false,
  });

  mat.userData.isClayShader = true;
  mat.userData.glaze = opts.glaze || Boolean(opts.activeFinish);
  mat.userData.activeFinish = opts.activeFinish ?? null;
  return mat;
}
