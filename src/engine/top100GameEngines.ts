import type {
  GameRuntimeConfig,
  ProjectionMode,
  Top100CraftPillars,
  Top100EngineCategory,
  Top100EngineEntry,
  Top100EngineMatchScore,
  Top100EngineResearchReport,
  UniversalAssetAdapterEntry,
} from './types';

export const TOP_100_ENGINE_CATEGORIES: Array<{
  id: Top100EngineCategory | 'all';
  label: string;
}> = [
  { id: 'all', label: 'All 100 Engines' },
  { id: 'aaa_3d', label: 'AAA 3D & Flagship' },
  { id: 'oss_3d_webgl', label: 'OSS 3D & WebGL' },
  { id: 'indie_2d_mobile', label: '2D / 2.5D & Mobile' },
  { id: 'html5_micro', label: 'HTML5 Instant Micro' },
  { id: 'rpg_narrative', label: 'RPG & Narrative' },
  { id: 'voxel_fantasy_native', label: 'Voxel, Fantasy & Native ECS' },
];

type EngineTuple = [
  id: string,
  name: string,
  category: Top100EngineCategory,
  platforms: Array<'Desktop' | 'Mobile' | 'Web' | 'Console'>,
  dimensions: Top100EngineEntry['dimensions'],
  primaryLang: string,
  license: string,
  mobileFootprintScore: number,
  desktopPowerScore: number,
  renderPipeline: string,
  formatsSupported: string[],
  flagshipShippedTrait: string,
  mungilAdapterStrategy: string,
];

const RAW_100_ENGINES: EngineTuple[] = [
  // 1-15: AAA 3D & Flagship Commercial Engines
  ['unreal_5', 'Unreal Engine 5', 'aaa_3d', ['Desktop', 'Mobile', 'Console'], '3D', 'C++ / Blueprint', 'EULA', 5, 10, 'Nanite / Lumen / VSM', ['.uasset', '.fbx', '.gltf', '.wav'], 'Virtualized micropolygon detail & dynamic multi-bounce GI', 'Downsample Nanite clusters to <60K tris + baked SH probe for Itel A70'],
  ['unity', 'Unity Engine', 'aaa_3d', ['Desktop', 'Mobile', 'Web', 'Console'], '2D/2.5D/3D', 'C#', 'Proprietary', 8, 9, 'URP / HDRP / SRP Batcher', ['.prefab', '.fbx', '.glb', '.png', '.ogg'], 'Cross-platform mobile SRP batching & tight object-pooled 2D/3D loops', 'Map SRP batch groups into Qolbu InstancedMesh (<=35 draw calls)'],
  ['godot_4', 'Godot Engine 4', 'aaa_3d', ['Desktop', 'Mobile', 'Web'], '2D/2.5D/3D', 'GDScript / C#', 'MIT', 9, 8, 'Vulkan Forward+ / GLES3 Compat', ['.tscn', '.tres', '.glb', '.webp'], 'Node scene tree composition + ultra-light GLES3 mobile compatibility', 'Translate .tscn node hierarchy into SoAWorld + FSM transition nodes'],
  ['cryengine', 'CryEngine V', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++ / C#', 'Royalty', 3, 10, 'SVOGI / Volumetric Cloud', ['.cgf', '.dds', '.fbx'], 'Real-time voxel cone GI, dense foliage wind & atmospheric depth', 'Map SVOGI indirect bounce coefficients into LumenBounceScratch'],
  ['o3de', 'Open 3D Engine (O3DE)', 'aaa_3d', ['Desktop', 'Mobile'], '3D', 'C++ / Lua', 'Apache-2.0', 6, 9, 'Atom PBR / RayTracing', ['.azmodel', '.fbx', '.gltf'], 'Modular Gem ECS & multi-threaded job graph for simulation scale', 'Bind AzEntity component masks to Qolbu SoAWorld 128-slot TypedArrays'],
  ['frostbite', 'Frostbite', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 2, 10, 'PBR Destruction / FrameGraph', ['.fbx', '.exr', '.wav'], 'Micro-destruction physics, dynamic weather & squad tactical audio', 'Adopt FrameGraph pass ordering + impact hitstop & impulse shockwaves'],
  ['re_engine', 'RE Engine', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++ / C#', 'In-House', 4, 10, 'Subsurface / Tight 60fps PBR', ['.mesh', '.tex', '.wav'], 'Photorealistic skin/eye shaders with locked high-FPS combat framing', 'Apply specular eye/skin balance + crisp 40ms parry hitstop timing'],
  ['decima', 'Decima Engine', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 3, 10, 'Horizon Terrain / Atmospheric Scatter', ['.gltf', '.exr'], 'Vast procedural biomes, volumetric Rayleigh sky & dense crowd AI', 'Use Rayleigh sky gradient + predictive chunk eviction under <1GB VRAM'],
  ['source_2', 'Source 2', 'aaa_3d', ['Desktop'], '3D', 'C++ / Lua', 'Proprietary', 5, 9, 'Rubikon Physics / Forward+ VR', ['.vmdl', '.vmat', '.wav'], 'Crisp player movement air-control, clean readability & solid hitboxes', 'Adopt coyote/jump buffer & deterministic Circle-vs-AABB slide collision'],
  ['id_tech_7', 'id Tech 7', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 5, 10, 'MegaTexture / Vulkan Async Compute', ['.bmodel', '.dds'], 'Zero-stutter Virtual Texturing streaming at locked high framerates', 'Power ZeroGcVirtualTextureAllocator offscreen tile eviction under 280MB'],
  ['rage_rockstar', 'RAGE (Rockstar)', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 2, 10, 'Euphoria Physics / World Stream', ['.ydr', '.ytd'], 'Living 24h NPC schedules, procedural physics reactions & world streaming', 'Inject 15Hz NPC scheduler states & origin-rebasing tile grid'],
  ['snowdrop', 'Snowdrop Engine', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 3, 10, 'Dynamic GI / Volumetric Snow', ['.fbx', '.dds'], 'Seamless day-night climate shifts & node-based shader/scripting clarity', 'Drive sunElevationDeg + fogDensity climate ramps from GDD mood'],
  ['dunia', 'Dunia Engine', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 3, 9, 'Dynamic Fire/Wind Propagation', ['.fbx', '.wav'], 'Emergent systemic world interactions & systemic AI flank perception', 'Feed systemic hazard tags & Flanker/Swarmer AI token pools'],
  ['creation_2', 'Creation Engine 2', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++ / Papyrus', 'In-House', 3, 9, 'Persistent Object World / GI', ['.nif', '.dds'], 'Persistent item ownership, branching quest state & faction memory', 'Serialize quest state flags & CRC32-sealed backup workspace saves'],
  ['fox_engine', 'Fox Engine', 'aaa_3d', ['Desktop', 'Console'], '3D', 'C++', 'In-House', 5, 9, 'Linear Photometric PBR', ['.fbx', '.dds'], 'Physically calibrated albedo/roughness ratios & stealth AI cones', 'Enforce PBR roughness >= 0.25 contrast & stealth perception sight-cone'],

  // 16-32: OSS 3D, WebGL & Cross-Platform Engines
  ['three_r3f', 'Three.js / R3F', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '3D', 'TypeScript / JS', 'MIT', 9, 8, 'WebGL2 / WebGPU ACES Filmic', ['.glb', '.gltf', '.obj', '.webp'], 'Universal browser 3D standard with InstancedMesh & post-processing', 'Native Qolbu primary 3D runtime with software-GL safe guard'],
  ['babylon_js', 'Babylon.js', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '3D', 'TypeScript / JS', 'Apache-2.0', 9, 9, 'WebGPU / WebGL2 PBR + ThinInstances', ['.glb', '.babylon', '.ktx2'], 'Clean PBR materials, ThinInstances & WebXR mobile performance', 'Adopt ThinInstance matrix pooling & KTX2/ASTC texture compression rules'],
  ['playcanvas', 'PlayCanvas', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '3D', 'JavaScript / TS', 'MIT', 10, 8, 'Mobile-First WebGL2 Clustered PBR', ['.glb', '.basis', '.json'], 'Sub-second mobile browser load & aggressive draw-call batching', 'Mirror Basis/ASTC 512px atlas & <=35 draw-call mobile ceiling'],
  ['bevy', 'Bevy Engine', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '2D/2.5D/3D', 'Rust', 'MIT/Apache-2.0', 8, 9, 'wgpu Clustered PBR + Archetype ECS', ['.gltf', '.glb', '.wgsl'], 'Cache-coherent pure ECS schedules & zero-allocation system queries', 'Directly inspires Qolbu SoAWorld TypedArrays & FixedStepClock schedule'],
  ['stride', 'Stride (Xenko)', 'oss_3d_webgl', ['Desktop', 'Mobile'], '3D', 'C#', 'MIT', 7, 8, 'Vulkan / D3D12 Clustered Forward', ['.fbx', '.gltf', '.sdm'], 'Multi-threaded C# PBR pipeline with clean entity-component scene graph', 'Map clustered light budgets to 1 directional + 1 hemi + max 2 point lights'],
  ['flax_engine', 'Flax Engine', 'oss_3d_webgl', ['Desktop', 'Mobile'], '3D', 'C# / C++', 'EULA/Source', 7, 9, 'DDGI / SDF Shadows / C++ Core', ['.fbx', '.flax', '.wav'], 'Fast C++/C# hot compilation & real-time SDF GI on mid-tier hardware', 'Use fast shader compile cache + SDF ambient shadow blobs on mobile'],
  ['wicked_engine', 'Wicked Engine', 'oss_3d_webgl', ['Desktop', 'Console'], '3D', 'C++', 'MIT', 6, 9, 'DX12/Vulkan Bindless RayTracing', ['.gltf', '.obj', '.wic'], 'Zero-bloat C++ engine with voxel GI, meshlets & clean profiler', 'Adopt compact C99/C++17 native module layout & per-pass GPU profiler'],
  ['wonderland', 'Wonderland Engine', 'oss_3d_webgl', ['Mobile', 'Web', 'Desktop'], '3D', 'TypeScript / WASM', 'Proprietary', 10, 7, 'WASM + WebGL2 Instanced Batching', ['.glb', '.bin', '.webp'], 'Built specifically for 60fps mobile WebGL/XR with tiny heap churn', 'Mirror WASM-style flat TypedArray buffers & zero-GC frame update'],
  ['needle_engine', 'Needle Engine', 'oss_3d_webgl', ['Web', 'Mobile', 'Desktop'], '3D', 'TypeScript', 'Commercial', 9, 8, 'Progressive glTF + Three.js WebXR', ['.glb', '.gltf', '.ktx2'], 'Progressive LOD asset streaming & tight glTF compression pipelines', 'Integrate glTF quantized geometry + 512px progressive texture streaming'],
  ['rogue_engine', 'Rogue Engine', 'oss_3d_webgl', ['Web', 'Desktop', 'Mobile'], '3D', 'TypeScript', 'Commercial', 9, 8, 'Three.js Component Scene Graph', ['.glb', '.reproj'], 'Componentized Three.js behavior hooks with rapid web/mobile builds', 'Map behavior hooks into Qolbu FSM onEnter/onUpdate script descriptors'],
  ['armory3d', 'Armory3D', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '3D', 'Haxe / Kha', 'zlib', 9, 8, 'Blender-Integrated PBR Pipeline', ['.blend', '.arm', '.glb'], 'Direct Blender Cycles/Principled BSDF parity across native & HTML5', 'Normalize Principled roughness/metalness defaults for Style Bible locks'],
  ['upbge', 'UPBGE', 'oss_3d_webgl', ['Desktop'], '3D', 'Python / C++', 'GPL-3.0', 4, 8, 'Eevee Real-Time PBR', ['.blend', '.gltf'], 'Rapid Eevee look-dev, logic bricks & real-time viewport iteration', 'Translate logic brick triggers -> deterministic StateMachineTransition guards'],
  ['panda3d', 'Panda3D', 'oss_3d_webgl', ['Desktop', 'Mobile'], '3D', 'Python / C++', 'BSD-3', 7, 7, 'OpenGL / GLES Scene Graph', ['.bam', '.egg', '.gltf'], 'Battle-tested scene graph & rapid gameplay prototyping discipline', 'Convert scene-graph hierarchy into flat InstancedMesh render buckets'],
  ['urho3d', 'Urho3D / RBFX', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'C++ / AngelScript', 'MIT', 9, 8, 'Lightweight Forward/Deferred GLES2+', ['.mdl', '.ani', '.xml'], 'Ultra-portable Android 5+ GLES2/3 runtime with tiny APK footprint', 'Use GLES3/WebGL1 safe shader precision & compact Android NDK packing'],
  ['torque3d', 'Torque3D', 'oss_3d_webgl', ['Desktop'], '3D', 'C++ / TorqueScript', 'MIT', 5, 7, 'OpenGL/D3D Terrain & Netcode', ['.dae', '.dts'], 'Authoritative client-server prediction & large outdoor terrain rigs', 'Adopt snapshot rewind bounds & deterministic fixed-step sim clocks'],
  ['dry_engine', 'Dry Engine', 'oss_3d_webgl', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'C++', 'MIT', 9, 7, 'Lightweight Fork of Urho3D', ['.mdl', '.glb'], 'Streamlined mobile C++ engine eliminating legacy runtime bloat', 'Apply BuildAuditor dead-code stripping & zero-RTTI C++17 flags'],
  ['bs_framework', 'bs::framework', 'oss_3d_webgl', ['Desktop'], '3D', 'C++14', 'MIT', 5, 8, 'Modern C++ PBR Deferred/Clustered', ['.fbx', '.obj'], 'Clean modern C++ architecture separating core, renderer & scripting', 'Enforce strict module boundaries between Core, Asset, Audio & Render'],

  // 33-52: 2D / 2.5D Indie & Mobile Powerhouses
  ['gamemaker', 'GameMaker', 'indie_2d_mobile', ['Desktop', 'Mobile', 'Web', 'Console'], '2D/2.5D', 'GML', 'Commercial/Free', 9, 8, 'Batched Texture Page 2D Sprite', ['.yy', '.png', '.ogg'], 'Snappy 2D action game-feel (Hyper Light Drifter, Undertale, Hotline Miami)', 'Adopt texture-page atlas packing + sub-pixel camera shake trauma'],
  ['construct_3', 'Construct 3', 'indie_2d_mobile', ['Web', 'Mobile', 'Desktop'], '2D/2.5D', 'Event Sheet / JS', 'Commercial', 10, 7, 'WebGL2 Sprite Batch + WebWorker', ['.c3p', '.webp', '.webm'], 'Instant browser/Android export with event-sheet clarity & WebP atlases', 'Map event sheets -> declarative FSM nodes + 512px lossless WebP sheets'],
  ['gdevelop', 'GDevelop', 'indie_2d_mobile', ['Web', 'Mobile', 'Desktop'], '2D/2.5D/3D', 'Events / TS / PixiJS', 'MIT', 10, 7, 'PixiJS + Three.js Hybrid', ['.json', '.png', '.webp'], 'No-code behavior presets (platformer, top-down, tween) for mobile', 'Bind pre-tuned movement behaviors into GameRuntimeConfig mechanicsTags'],
  ['defold', 'Defold', 'indie_2d_mobile', ['Mobile', 'Web', 'Desktop', 'Console'], '2D/2.5D/3D', 'Lua / C++', 'Defold-1.0', 10, 8, 'Zero-GC Lua + Tiny Native Binary', ['.collection', '.atlas', '.glb'], 'Sub-5MB Android APK & rock-solid 60fps on entry-level smartphones', 'Adopt Defold tiny-binary mindset + pre-allocated particle/audio pools'],
  ['cocos_creator', 'Cocos Creator', 'indie_2d_mobile', ['Mobile', 'Web', 'Desktop'], '2D/2.5D/3D', 'TypeScript', 'MIT', 10, 8, 'Mobile-Native GLES2/3 + WebGL', ['.scene', '.prefab', '.astc'], 'Dominant Asian mobile RPG/action engine with ASTC texture compression', 'Enforce ASTC_6x6_UNORM atlas compression & mobile touch safe-zones'],
  ['cocos2dx', 'Cocos2d-x', 'indie_2d_mobile', ['Mobile', 'Desktop'], '2D', 'C++ / Lua', 'MIT', 10, 7, 'C++ GLES2 Sprite Batching', ['.plist', '.png', '.wav'], 'Ultra-low-RAM C++ mobile action loops compatible back to Android 5', 'Align Android minSdk 21 native C++17 fallback & sprite batching'],
  ['solar2d', 'Solar2D (Corona)', 'indie_2d_mobile', ['Mobile', 'Desktop', 'Web'], '2D', 'Lua', 'MIT', 10, 6, 'OpenGL ES 2D Mobile Pipeline', ['.lua', '.png', '.ogg'], 'Fast mobile UI layout scaling & low-battery 2D physics games', 'Auto-scale HUD across narrow 360px portrait and 16:9 landscape'],
  ['phaser_3', 'Phaser 3', 'indie_2d_mobile', ['Web', 'Mobile', 'Desktop'], '2D/2.5D', 'TypeScript / JS', 'MIT', 10, 8, 'WebGL Multi-Texture + Canvas2D', ['.json', '.webp', '.tmj'], 'Gold-standard HTML5 2D engine with Canvas2D automatic fallback', 'Power Qolbu Canvas2D Fallback renderer & Tiled .tmj map compatibility'],
  ['pixijs', 'PixiJS v8', 'indie_2d_mobile', ['Web', 'Mobile', 'Desktop'], '2D', 'TypeScript', 'MIT', 10, 8, 'WebGPU / WebGL2 Ultra Sprite Batch', ['.png', '.webp', '.json'], 'Fastest 2D GPU sprite/tilemap batcher for web & Capacitor mobile', 'Adopt 512x512 ShelfAtlas single-bind quad batching'],
  ['love2d', 'LÖVE (Love2D)', 'indie_2d_mobile', ['Desktop', 'Mobile'], '2D', 'Lua', 'zlib', 9, 7, 'OpenGL / GLES2 Instant 2D', ['.lua', '.png', '.ogg'], 'Minimalist Balatro-class rapid 2D polish, shaders & crisp juicy UI', 'Apply spring-eased UI feedback + crisp pixel outline shader rules'],
  ['raylib', 'Raylib', 'indie_2d_mobile', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'C99 / C++', 'zlib', 10, 8, 'rlgl Portable GL 1.1–4.3 / ES2', ['.glb', '.obj', '.wav'], 'Zero-bloat C99 API compiling cleanly to Android, Windows & WebAssembly', 'Match portable C99 mungil.h zero-allocation structs & fixed sim clock'],
  ['monogame', 'MonoGame', 'indie_2d_mobile', ['Desktop', 'Mobile', 'Console'], '2D/3D', 'C#', 'Ms-PL', 8, 8, 'Cross-Platform GraphicsDevice', ['.xnb', '.png', '.wav'], 'Proven indie hits (Celeste, Stardew Valley, Hades roots) precision physics', 'Integrate Celeste 100ms coyote time, input buffer & crisp fixed-dt loops'],
  ['fna', 'FNA', 'indie_2d_mobile', ['Desktop', 'Console'], '2D/3D', 'C#', 'Ms-PL', 7, 8, 'FNA3D Vulkan/Metal/GL Reimpl', ['.xnb', '.ogg'], 'Preserved deterministic XNA precision across modern 64-bit platforms', 'Maintain deterministic fixed-point / fixed-step replay reproducibility'],
  ['haxeflixel', 'HaxeFlixel', 'indie_2d_mobile', ['Web', 'Desktop', 'Mobile'], '2D', 'Haxe', 'MIT', 9, 7, 'OpenFL Cross-Target 2D', ['.png', '.xml', '.ogg'], 'Crisp sprite animations, tilemaps & state-driven retro action games', 'Map FlxState lifecycle & hitboxes directly to FSM + Pixel Sprite v6'],
  ['heaps_io', 'Heaps.io', 'indie_2d_mobile', ['Desktop', 'Console', 'Mobile', 'Web'], '2D/3D', 'Haxe', 'MIT', 9, 9, 'Normal-Mapped 2D + 3D PBR', ['.fbx', '.png', '.wav'], 'Dead Cells normal-mapped dynamic 2D lighting & 60fps mobile combat', 'Blend 2.5D normal-lit sprites with crisp hitstop & telegraph cues'],
  ['starling', 'Starling Framework', 'indie_2d_mobile', ['Mobile', 'Desktop'], '2D', 'ActionScript / Haxe', 'BSD-2', 9, 6, 'Stage3D GPU Texture Atlas', ['.xml', '.png'], 'Pioneering mobile GPU texture-atlas batching & low-memory pooling', 'Reuse Starling pool & quad-batch discipline for particle emitters'],
  ['dragonruby', 'DragonRuby GTK', 'indie_2d_mobile', ['Desktop', 'Mobile', 'Web'], '2D', 'Ruby / C', 'Commercial', 9, 7, 'SDL2 Native 60fps Fixed Loop', ['.rb', '.png', '.wav'], 'Hot-reloaded deterministic 60Hz ticks with tiny runtime overhead', 'Keep 60Hz/30Hz tick invariants isolated from UI rendering'],
  ['ct_js', 'Ct.js', 'indie_2d_mobile', ['Web', 'Desktop', 'Mobile'], '2D', 'TypeScript / JS', 'MIT', 10, 7, 'PixiJS Visual 2D Editor', ['.ict', '.png'], 'Beginner-accessible visual templates backed by clean PixiJS runtime', 'Offer instant genre starter templates (Action, Iso, Drift, Top-Down)'],
  ['microstudio', 'microStudio', 'indie_2d_mobile', ['Web', 'Mobile', 'Desktop'], '2D/3D', 'microScript / JS / Lua', 'MIT', 10, 6, 'Integrated Sprite/Map/Audio IDE', ['.ms', '.png'], 'All-in-one lightweight browser sprite, map, audio & code studio', 'Mirror unified all-in-one Director -> Sandbox -> Sprite -> Audio UX'],
  ['stencyl', 'Stencyl', 'indie_2d_mobile', ['Desktop', 'Mobile', 'Web'], '2D', 'Haxe / Visual Blocks', 'Commercial', 9, 6, 'OpenFL Box2D 2D Engine', ['.png', '.ogg'], 'Clean tile collision snapping & mobile virtual button ergonomics', 'Enforce >=44px mobile touch controls & solid tile AABB collision'],

  // 53-66: HTML5 Instant & Micro Engines
  ['kaplay_kaboom', 'KAPLAY / Kaboom.js', 'html5_micro', ['Web', 'Mobile', 'Desktop'], '2D', 'TypeScript / JS', 'MIT', 10, 7, 'Lightweight WebGL2 Component 2D', ['.png', '.wav'], 'Expressive component composition (pos, body, area, health) in minimal LOC', 'Generate concise readable standalone HTML5 exported game scripts'],
  ['excalibur_js', 'Excalibur.js', 'html5_micro', ['Web', 'Mobile', 'Desktop'], '2D', 'TypeScript', 'BSD-2', 9, 7, 'TypeScript WebGL2 + Canvas2D', ['.ts', '.png', '.tmj'], 'Strongly-typed TS actors, scenes, timers & Tiled map loader', 'Support Tiled .tmj JSON maps & strongly-typed FSM actor hooks'],
  ['littlejs', 'LittleJS', 'html5_micro', ['Web', 'Mobile', 'Desktop'], '2D', 'JavaScript', 'MIT', 10, 7, 'Single-Batch WebGL2 + ZzFX', ['.js', '.png'], 'Full game engine + physics + particles + audio under ~15KB zipped', 'Drive ultra-light standalone HTML5 export & ZzFX zero-KB procedural SFX'],
  ['kontra_js', 'Kontra.js', 'html5_micro', ['Web', 'Mobile'], '2D', 'JavaScript', 'MIT', 10, 6, 'Canvas2D Micro-Pool Library', ['.js', '.png'], 'Tree-shakeable 2KB–5KB game loop & SpritePool for js13k mobile speed', 'Use Kontra SpritePool pattern in Canvas2D Fallback mode'],
  ['melonjs', 'MelonJS', 'html5_micro', ['Web', 'Mobile', 'Desktop'], '2D', 'JavaScript / TS', 'MIT', 9, 7, 'WebGL + Canvas2D Tiled Engine', ['.tmj', '.png', '.ogg'], 'Mature HTML5 platformer/RPG Tiled integration & object pooling', 'Directly parses isometric/orthogonal tilemaps + entity pool reuse'],
  ['crafty_js', 'Crafty.js', 'html5_micro', ['Web', 'Mobile'], '2D', 'JavaScript', 'MIT', 10, 5, 'DOM/Canvas Entity Component', ['.js', '.png'], 'Ultra-compatible Canvas/DOM hybrid fallback for oldest mobile browsers', 'Ensure graceful fallback if WebGL context is unavailable'],
  ['impact_js', 'ImpactJS', 'html5_micro', ['Web', 'Mobile'], '2D', 'JavaScript', 'MIT', 9, 6, 'Canvas2D Fixed-Step + Weltmeister', ['.json', '.png'], 'Pioneered clean HTML5 fixed-timestep entity collision & tile layers', 'Preserve strict fixed-step update separation from render'],
  ['qici_engine', 'QiciEngine', 'html5_micro', ['Web', 'Mobile'], '2D', 'JavaScript', 'MIT', 9, 6, 'Phaser-Backed Prefab Editor', ['.json', '.png'], 'Prefab-driven web UI & responsive anchor scaling across screen ratios', 'Apply responsive anchor scaling across 360px mobile & 1440px desktop'],
  ['enchant_js', 'enchant.js', 'html5_micro', ['Web', 'Mobile'], '2D', 'JavaScript', 'MIT', 10, 5, 'Lightweight Mobile Touch HTML5', ['.js', '.png'], 'Early mobile-browser touch pad & RPG sprite animation simplicity', 'Keep touch joystick/action buttons snappy with pointer capture'],
  ['limejs', 'LimeJS', 'html5_micro', ['Web', 'Mobile'], '2D', 'JavaScript', 'Apache-2.0', 9, 5, 'Canvas/DOM Mobile WebView', ['.js', '.png'], 'Retina/DPR-aware Canvas scaling tailored for early Android WebViews', 'Cap DPR <= 1.25 on Itel A70 to preserve fill-rate while staying crisp'],
  ['akihabara', 'Akihabara', 'html5_micro', ['Web'], '2D', 'JavaScript', 'MIT', 10, 5, 'Retro Pixel Canvas2D', ['.js', '.png'], 'Authentic 8-bit/16-bit arcade frame cadence & pixel crispness', 'Enforce imageSmoothingEnabled=false for pixel-art modes'],
  ['turbulenz', 'Turbulenz', 'html5_micro', ['Web', 'Desktop'], '3D/2D', 'TypeScript / JS', 'MIT', 7, 8, 'WebGL Forward/Deferred Engine', ['.json', '.png'], 'Ahead-of-its-time JS/TS typed math arrays & WebGL shader caching', 'Cache compiled ShaderProgram uniforms & typed Float32Array matrices'],
  ['goo_engine', 'Goo Engine', 'html5_micro', ['Web', 'Mobile'], '3D', 'JavaScript', 'MIT', 8, 7, 'WebGL ECS + State Machine', ['.json', '.glb'], 'Browser 3D ECS paired with visual FSM behavior state graphs', 'Combine visual FSM node editor directly with live 3D arena entities'],
  ['copperlicht', 'CopperLicht', 'html5_micro', ['Web', 'Desktop'], '3D', 'JavaScript / TS', 'zlib', 9, 7, 'Lightweight WebGL Lightmap 3D', ['.ccbjs', '.obj'], 'Tiny WebGL 3D engine with baked lightmaps for low-end GPUs', 'Bake static ambient occlusion / hemisphere lighting for zero-shadow GPU tiers'],

  // 67-80: RPG, Narrative & Visual Novel Engines
  ['rpg_maker_mz', 'RPG Maker MZ', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D', 'JavaScript', 'Commercial', 9, 7, 'PixiJS Tilemap + Effekseer', ['.json', '.png', '.ogg'], 'Structured RPG party stats, turn/action progression & event triggers', 'Generate 3-phase RPG progression curves + clear quest objectives'],
  ['rpg_maker_mv', 'RPG Maker MV', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D', 'JavaScript', 'Commercial', 9, 6, 'PixiJS HTML5 Cross-Export', ['.json', '.png', '.m4a'], 'Cross-platform web/Android RPG deployment with clean plugin hooks', 'Provide plugin-clean JS hooks & balanced stat/damage formulas'],
  ['renpy', 'Ren\'Py', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D', 'Python / RenPy', 'MIT', 9, 7, 'OpenGL/GLES2 Layered Portrait UI', ['.rpy', '.png', '.webp'], 'World-class dialogue branching, rollback history & portrait expressions', 'Adopt 8 facial expression archetypes & branching oracle dialogue hooks'],
  ['twine', 'Twine', 'rpg_narrative', ['Web', 'Mobile', 'Desktop'], '2D', 'HTML / JS / Harlowe', 'GPL-3.0', 10, 5, 'Hypertext Narrative Graph', ['.html', '.twee'], 'Zero-overhead branching story graph with instant HTML export', 'Verify all dialogue/quest branches are reachable without dead ends'],
  ['ink_inkle', 'Ink (Inkle)', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'Ink / C# / JS', 'MIT', 10, 7, 'Narrative Middleware VM', ['.ink', '.json'], 'Award-winning reactive narrative weaving seamlessly into 3D/2D gameplay', 'Bind story variables & character quotes directly to GameSpec v2 Soul'],
  ['yarn_spinner', 'Yarn Spinner', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'Yarn / C# / TS', 'MIT', 10, 7, 'Dialogue Node Compiler', ['.yarn', '.json'], 'Clean Night-in-the-Woods style branching dialogue & localization tags', 'Preserve localization-safe string IDs & concise non-intrusive subtitles'],
  ['fungus', 'Fungus', 'rpg_narrative', ['Desktop', 'Mobile'], '2D/3D', 'C# / Visual Flow', 'MIT', 9, 6, 'Flowchart Narrative Blocks', ['.asset', '.json'], 'Visual narrative flowcharts integrated smoothly with camera/audio cues', 'Trigger camera/audio cues alongside Oracle narrative guidance'],
  ['bitsy', 'Bitsy', 'rpg_narrative', ['Web', 'Mobile', 'Desktop'], '2D', 'JavaScript', 'MIT', 10, 5, 'Minimalist Micro-Pixel World', ['.bitsy', '.html'], 'Proof that strict 3-color constraints create unforgettable atmosphere', 'Validate 60-30-10 restrained palette discipline for maximum clarity'],
  ['gb_studio', 'GB Studio', 'rpg_narrative', ['Web', 'Mobile', 'Desktop'], '2D', 'C / JS Retro', 'MIT', 10, 6, '4-Shade Retro Tile & Audio', ['.gbsproj', '.png'], 'Tight tile/sprite memory discipline & catchy chiptune 4-channel motifs', 'Keep sprite tile atlases compact & chiptune melodies loop-clean'],
  ['rpg_paper_maker', 'RPG Paper Maker', 'rpg_narrative', ['Desktop', 'Web'], '2.5D', 'TypeScript / Three.js', 'GPL-3.0', 8, 7, 'Three.js 2.5D HD-2D Sprites', ['.json', '.png', '.glb'], 'Octopath-inspired 2.5D upright sprites inside 3D lighting & camera rig', 'Power 2.5D Isometric billboard sprites on PBR stone terrain'],
  ['pixel_game_maker_mv', 'Pixel Game Maker MV', 'rpg_narrative', ['Desktop', 'Console'], '2D', 'JavaScript', 'Commercial', 8, 7, 'Multi-Layer 2D Action FSM', ['.json', '.png'], 'Visual state-machine driven 2D action platformers & Metroidvanias', 'Mirror visual FSM state-action graph directly in FSM & QA tab'],
  ['tyranobuilder', 'TyranoBuilder', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D', 'HTML5 / JS', 'Commercial', 9, 6, 'HTML5 Visual Novel UI', ['.ks', '.png'], 'Accessible multi-device visual storytelling with crisp UI transitions', 'Reuse clean non-overlapping dialogue bar & quick-skip accessibility'],
  ['naninovel', 'Naninovel', 'rpg_narrative', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'C# / NaniScript', 'Commercial', 8, 7, 'Layered Character + 3D Camera', ['.nani', '.png'], 'AAA-grade character layering, lip-sync states & live camera pans', 'Combine Pixel Sprite v6 expressions with live camera framing'],
  ['ags_adventure', 'Adventure Game Studio', 'rpg_narrative', ['Desktop', 'Mobile'], '2D', 'AGS Script / C++', 'Artistic-2.0', 8, 6, 'Point-and-Click Room Walkmesh', ['.crm', '.png'], 'Walkmesh pathfinding, hotspots & inventory interaction verbs', 'Use walkable nav-clearance checks so spawns never clip obstacles'],

  // 81-100: Voxel, Fantasy Consoles, Native ECS & Simulation Engines
  ['pico_8', 'PICO-8', 'voxel_fantasy_native', ['Web', 'Desktop', 'Mobile'], '2D', 'Lua', 'Commercial', 10, 6, '128x128 Fantasy Console', ['.p8', '.png'], 'Masterclass in tight game-feel, 16-color harmony & instant replayability', 'Enforce crisp silhouette & instant 1-click Play restart loop'],
  ['tic_80', 'TIC-80', 'voxel_fantasy_native', ['Web', 'Desktop', 'Mobile'], '2D', 'Lua / JS / Wasm', 'MIT', 10, 6, '240x136 Open Fantasy Console', ['.tic', '.lua'], 'Open-source 4-channel chiptune & compact map/sprite memory carts', 'Pack binary assets into compact CRC32-verified .qbin cartridges'],
  ['voxatron', 'Voxatron', 'voxel_fantasy_native', ['Desktop', 'Web'], '3D', 'Lua', 'Commercial', 9, 7, 'Voxel Arena Physics', ['.vx', '.png'], 'Juicy destructible voxel arenas & crisp arcade wave pacing', 'Synthesize voxel_steppes stepped arena topology & hit particles'],
  ['luanti_minetest', 'Luanti (Minetest)', 'voxel_fantasy_native', ['Desktop', 'Mobile'], '3D', 'C++ / Lua', 'LGPL-2.1', 9, 8, 'Irrlicht / OpenGL Voxel Modding', ['.lua', '.png', '.obj'], 'Massive voxel chunks streaming cleanly on low-end Android phones', 'Use chunked origin-rebasing & greedy voxel face culling'],
  ['terasology', 'Terasology', 'voxel_fantasy_native', ['Desktop'], '3D', 'Java', 'Apache-2.0', 5, 8, 'Modular ECS Voxel World', ['.prefab', '.png'], 'Procedural ecosystem generation & modular world-gen facet pipelines', 'Drive biome terrain & procedural obstacle placement via seed facets'],
  ['voxel_js', 'Voxel.js', 'voxel_fantasy_native', ['Web', 'Mobile'], '3D', 'JavaScript', 'BSD-2', 9, 6, 'WebGL Greedy Chunk Mesher', ['.js', '.png'], 'Browser-native voxel chunk meshing with zero external binary tools', 'Merge adjacent voxel blocks into minimal InstancedMesh matrices'],
  ['ursina', 'Ursina Engine', 'voxel_fantasy_native', ['Desktop'], '2D/3D', 'Python', 'MIT', 6, 7, 'Panda3D Ergonomic Python Wrapper', ['.py', '.obj', '.glb'], 'Ultra-readable concise gameplay scripts for rapid 3D prototyping', 'Keep generated game scripts clean, modular & human-editable'],
  ['pygame', 'Pygame CE', 'voxel_fantasy_native', ['Desktop', 'Mobile'], '2D', 'Python / SDL2', 'LGPL-2.1', 8, 6, 'SDL2 Blit & Rect Physics', ['.py', '.png', '.wav'], 'Universal teaching standard for clean rect collisions & game loops', 'Enforce deterministic Rect/Circle-AABB separation & clear game states'],
  ['arcade_py', 'Python Arcade', 'voxel_fantasy_native', ['Desktop'], '2D', 'Python / OpenGL', 'MIT', 7, 7, 'Modern OpenGL SpriteList', ['.py', '.png', '.tmj'], 'GPU SpriteList batching & spatial hash grid collision detection', 'Use UniformSpatialGrid spatial hashing for O(1) broadphase queries'],
  ['flame_flutter', 'Flame (Flutter)', 'voxel_fantasy_native', ['Mobile', 'Web', 'Desktop'], '2D', 'Dart', 'MIT', 10, 7, 'Skia / Impeller Mobile Canvas', ['.dart', '.png', '.ogg'], 'Mobile-first Flutter Impeller 2D game loop with responsive overlays', 'Match mobile portrait/landscape HUD fluidity & touch responsiveness'],
  ['spritekit', 'Apple SpriteKit', 'voxel_fantasy_native', ['Mobile', 'Desktop'], '2D', 'Swift', 'Apple SDK', 10, 7, 'Metal Batched 2D Nodes', ['.sks', '.png', '.caf'], 'Effortless spring physics actions & crisp particle emitter presets', 'Keep pre-allocated 64-slot particle rings for zero-GC mobile bursts'],
  ['scenekit', 'Apple SceneKit', 'voxel_fantasy_native', ['Mobile', 'Desktop'], '3D', 'Swift', 'Apple SDK', 9, 8, 'Metal PBR Mobile 3D', ['.scn', '.usdz', '.dae'], 'High-efficiency mobile PBR materials & clean camera constraint rigs', 'Sync glTF PBR roughness/metalness cleanly across WebGL & mobile'],
  ['libgdx', 'LibGDX', 'voxel_fantasy_native', ['Mobile', 'Desktop', 'Web'], '2D/3D', 'Java / Kotlin', 'Apache-2.0', 10, 8, 'GLES2/3 Cross-Platform Android', ['.ktx', '.g3db', '.ogg'], 'Proven Android 5+ compatibility (Slay the Spire, Dead Cells mobile prep)', 'Target Android minSdk 21 WebGL/GLES parity & compact Gradle APK'],
  ['jmonkeyengine', 'jMonkeyEngine', 'voxel_fantasy_native', ['Desktop', 'Mobile'], '3D', 'Java', 'BSD-3', 7, 8, 'LWJGL / GLES3 PBR Scene', ['.j3o', '.gltf', '.wav'], 'Full 3D PBR, terrain LOD & bullet physics cleanly runnable on Android', 'Enforce Terrain/Prop LOD distance culling and <=60K active tris'],
  ['felgo', 'Felgo Engine', 'voxel_fantasy_native', ['Mobile', 'Desktop'], '2D', 'QML / C++', 'Commercial', 9, 7, 'Qt SceneGraph Mobile', ['.qml', '.png'], 'Adaptive multi-resolution mobile aspect ratios & live hot-reload UX', 'Support instant live Mechanics Customizer edits without reload'],
  ['ebitengine', 'Ebitengine', 'voxel_fantasy_native', ['Desktop', 'Mobile', 'Web'], '2D', 'Go', 'Apache-2.0', 10, 8, 'Single-Atlas Auto-Batched 2D', ['.go', '.png', '.ogg'], 'Automatic draw-call batching & deterministic cross-platform builds', 'Auto-merge draw calls under <=35 DC mobile envelope'],
  ['macroquad', 'Macroquad', 'voxel_fantasy_native', ['Desktop', 'Mobile', 'Web'], '2D/3D', 'Rust', 'MIT/Apache-2.0', 10, 7, 'miniquad GLES2/WebGL1', ['.rs', '.png', '.wav'], 'Single-file immediate-mode Rust games compiling to tiny WASM/APK', 'Guarantee zero external asset dependencies via procedural fallbacks'],
  ['fyrox', 'Fyrox Engine', 'voxel_fantasy_native', ['Desktop', 'Web'], '3D/2D', 'Rust', 'MIT', 7, 9, 'Rust Deferred/Forward PBR + UI', ['.rgs', '.fbx', '.gltf'], 'Memory-safe Rust 3D scene editor, lightmaps & animation state blending', 'Verify FSM animation blendMs transitions & memory-safe resource scopes'],
  ['entt_sdl3', 'EnTT + SDL3 C++', 'voxel_fantasy_native', ['Desktop', 'Mobile', 'Console'], '2D/3D', 'C++17 / C++20', 'MIT', 10, 9, 'Sparse-Set ECS + SDL3 GPU', ['.cpp', '.glb', '.qbin'], 'AAA sparse-set SoA ECS cache efficiency with native Android NDK speed', 'Mirror sparse-set generational handle safety in SoAWorld & mungil.h'],
  ['mungil_v13', 'MungilEngine V13 (Qolbu)', 'voxel_fantasy_native', ['Mobile', 'Web', 'Desktop'], '2D/2.5D/3D', 'TypeScript / C++17 / QVM13', 'MIT', 10, 9, 'Zero-GC SoA + Three.js/Canvas2D + QVM13', ['.qbin', '.qasm', '.glb', '.webp', '.html'], 'Unified AI-native Itel A70 30Hz + Desktop 60Hz multi-agent game runtime', 'Native Qolbu Engine v13.0 core orchestrating all 99 external engine DNA patterns'],
];

export const TOP_100_GAME_ENGINES: Top100EngineEntry[] = RAW_100_ENGINES.map((tuple, index) => ({
  rank: index + 1,
  id: tuple[0],
  name: tuple[1],
  category: tuple[2],
  platforms: tuple[3],
  dimensions: tuple[4],
  primaryLang: tuple[5],
  license: tuple[6],
  mobileFootprintScore: tuple[7],
  desktopPowerScore: tuple[8],
  renderPipeline: tuple[9],
  formatsSupported: tuple[10],
  flagshipShippedTrait: tuple[11],
  mungilAdapterStrategy: tuple[12],
}));

export const UNIVERSAL_ASSET_ADAPTERS: UniversalAssetAdapterEntry[] = [
  {
    sourceFamily: '3D Meshes & Scenes (UE5 / Unity / Godot / Blender / Cry / Babylon)',
    extensions: ['.glb', '.gltf', '.obj', '.fbx', '.tscn', '.prefab', '.arm', '.dae'],
    targetQolbuModule: 'Mesh/LOD',
    normalizationRule: 'Convert Y-up right-handed meters, triangulate indices, quantize normals, strip unused UV2+ channels.',
    mobileBudgetGuard: '<= 15,000 tris/mesh, <= 60,000 scene tris, <= 42 skeleton bones (Itel A70)',
  },
  {
    sourceFamily: '2D Sprites, Atlases & Tilemaps (GameMaker / Construct / Phaser / Pixi / PICO-8 / RPG Maker)',
    extensions: ['.png', '.webp', '.ktx2', '.astc', '.tmj', '.plist', '.atlas', '.p8'],
    targetQolbuModule: 'VirtualTexture/Atlas',
    normalizationRule: 'Pack into 512x512 ShelfAtlas single texture bind, preserve 1px outline alpha, generate low-res fallback mips.',
    mobileBudgetGuard: '<= 512px per tile on Itel A70, ASTC_6x6_UNORM / lossless WebP, <= 160MB active VT pool',
  },
  {
    sourceFamily: 'Adaptive Audio, Foley & Chiptune (FMOD/Wwise patterns / ZzFX / RenPy / Defold / Tone.js)',
    extensions: ['.wav', '.ogg', '.mp3', '.m4a', '.zzfx', '.xm'],
    targetQolbuModule: 'AudioPool',
    normalizationRule: 'Normalize -14 LUFS mono-safe 22.05kHz mix, bind BPM step metrics & ducking gain bus.',
    mobileBudgetGuard: 'AudioChannelPool hard cap 16 simultaneous voices, <= 16MB audio heap',
  },
  {
    sourceFamily: 'Gameplay Scripts, ECS & Narrative (GDScript / C# / Lua / Ink / Yarn / QASM)',
    extensions: ['.ts', '.js', '.gd', '.cs', '.lua', '.ink', '.yarn', '.qasm', '.qbin'],
    targetQolbuModule: 'FSM/Bytecode',
    normalizationRule: 'Compile into 6-state verified FSM + 8-byte fixed QVM13 bytecode with CRC32 seal & 64-cycle watchdog.',
    mobileBudgetGuard: 'Zero-GC fixed 30Hz sim step (maxSubsteps=3), 15Hz AI decimation, NaN/Inf sanitized',
  },
  {
    sourceFamily: 'UI / HUD & Multi-Platform Packaging (Figma / Construct / Flutter / LibGDX / Android Gradle)',
    extensions: ['.json', '.html', '.svg', '.gradle.kts', '.kt', '.cmake'],
    targetQolbuModule: 'Scene/Map',
    normalizationRule: 'Enforce 60-30-10 Style Bible tokens, >=85% unobstructed canvas viewport, and >=44px touch targets.',
    mobileBudgetGuard: '<= 35 draw calls, <= 280MB heap, Android minSdk 21 (Android 5+) zero deprecated APIs',
  },
];

export function searchTop100GameEngines(
  query: string,
  category: Top100EngineCategory | 'all' = 'all',
  platform: 'All' | 'Desktop' | 'Mobile' | 'Web' = 'All'
): Top100EngineEntry[] {
  const q = query.trim().toLowerCase();
  return TOP_100_GAME_ENGINES.filter((eng) => {
    if (category !== 'all' && eng.category !== category) return false;
    if (platform !== 'All' && !eng.platforms.includes(platform)) return false;
    if (!q) return true;
    return (
      eng.name.toLowerCase().includes(q) ||
      eng.primaryLang.toLowerCase().includes(q) ||
      eng.renderPipeline.toLowerCase().includes(q) ||
      eng.flagshipShippedTrait.toLowerCase().includes(q) ||
      eng.mungilAdapterStrategy.toLowerCase().includes(q) ||
      eng.formatsSupported.some((ext) => ext.toLowerCase().includes(q))
    );
  });
}

export function researchTop100EnginesForPrompt(
  prompt: string,
  dimensionMode: ProjectionMode = '3d_pbr',
  targetDevice = 'Itel A70 Android 5+',
  genre = 'Action RPG'
): Top100EngineResearchReport {
  const lowPrompt = `${prompt} ${genre} ${targetDevice}`.toLowerCase();
  const isMobileFocus = /itel|android|mobile|low|ringan|hemat|apk|3gb|eco/.test(lowPrompt);
  const isDesktopFocus = /desktop|ultra|4k|ray trac|path trac|rtx|pc|exe/.test(lowPrompt) && !isMobileFocus;
  const targetDeviceMode: Top100EngineResearchReport['targetDeviceMode'] = isMobileFocus
    ? 'mobile_low_entry'
    : isDesktopFocus
      ? 'desktop_ultra'
      : 'cross_platform';

  const want2D = dimensionMode === '2d_flat';
  const want25D = dimensionMode === '2.5d_isometric' || dimensionMode === 'pseudo_3d';
  const wantVoxel = /voxel|minecraft|cube|block/.test(lowPrompt);
  const wantNarrative = /story|rpg|dialogue|narrative|novel|lore|quest/.test(lowPrompt);
  const wantRacing = /drift|race|racing|synth|speed|car/.test(lowPrompt);

  const scored: Top100EngineMatchScore[] = TOP_100_GAME_ENGINES.map((engine) => {
    let score = 45;

    // Dimension alignment
    if (want2D && engine.dimensions.includes('2D')) {
      score += 18;
    } else if (want25D && (engine.dimensions.includes('2.5D') || engine.dimensions === '2D/2.5D/3D')) {
      score += 18;
    } else if (!want2D && !want25D && engine.dimensions.includes('3D')) {
      score += 18;
    }

    // Device target scoring
    if (targetDeviceMode === 'mobile_low_entry') {
      score += engine.mobileFootprintScore * 2.2;
      if (engine.platforms.includes('Mobile')) score += 6;
      if (engine.platforms.includes('Web')) score += 4;
    } else if (targetDeviceMode === 'desktop_ultra') {
      score += engine.desktopPowerScore * 2.2;
      if (engine.platforms.includes('Desktop')) score += 6;
    } else {
      score += (engine.mobileFootprintScore + engine.desktopPowerScore) * 1.1;
      if (engine.platforms.includes('Desktop') && engine.platforms.includes('Mobile')) score += 6;
    }

    // Genre & domain keywords bonus
    if (wantVoxel && engine.category === 'voxel_fantasy_native') score += 12;
    if (wantNarrative && engine.category === 'rpg_narrative') score += 12;
    if (wantRacing && (engine.id === 'outrun' || engine.id === 'three_r3f' || engine.id === 'playcanvas' || engine.id === 'littlejs')) {
      score += 8;
    }
    if (engine.id === 'mungil_v13' || engine.id === 'godot_4' || engine.id === 'three_r3f' || engine.id === 'defold' || engine.id === 'unity') {
      score += 4;
    }
    if (lowPrompt.includes(engine.name.toLowerCase()) || lowPrompt.includes(engine.id.replace('_', ' '))) {
      score += 16;
    }

    const fitScore = Math.min(99, Math.max(35, Math.round(score)));
    return {
      engine,
      fitScore,
      mobileFit: engine.mobileFootprintScore * 10,
      desktopFit: engine.desktopPowerScore * 10,
      extractedPattern: `${engine.flagshipShippedTrait} -> ${engine.mungilAdapterStrategy}`,
    };
  }).sort((a, b) => b.fitScore - a.fitScore || a.engine.rank - b.engine.rank);

  const topMatchedEngines = scored.slice(0, 5);
  const topNames = topMatchedEngines.map((m) => m.engine.name).join(' + ');

  const synthesizedCraftPillars: Top100CraftPillars = {
    graphicsArt: want2D
      ? `Hue-shifted 5-tone crisp pixel/vector silhouettes + 512px single-bind atlas (${topMatchedEngines[0]?.engine.name} & GameMaker/PixiJS pattern).`
      : want25D
        ? `Canonical 2:1 isometric depth sorting + normal-mapped PBR accents (${topMatchedEngines[0]?.engine.name} & Heaps.io/RPG Paper Maker).`
        : `ACES Filmic PBR, hemisphere-bounce GI approximation & clean 60-30-10 silhouette contrast (UE5/Three.js/Godot GLES3 pattern).`,
    audiovisual:
      `16-voice mono-safe adaptive BPM sequencer + ZzFX procedural SFX + 40ms parry hitstop & exponential-damped camera trauma (Celeste/LittleJS/RE Engine).`,
    storyPlot:
      `Reactive 3-act heroic loop with quoted Oracle dialogue hooks, environmental lore props & persistent world flags (Ink/Yarn/Godot pattern).`,
    gameMechanics:
      `Fixed 30Hz/60Hz deterministic tick, 100ms coyote time, input buffer, Circle-vs-AABB slide & dash-parry stamina economy (Source 2/MonoGame/Rapier).`,
    uiUx:
      `Diegetic corner-anchored tabular-nums HUD occupying <15% screen (>=85% unobstructed playfield) with >=44px touch targets (Construct/Figma/Solar2D).`,
    ioPersistence:
      `CRC32-sealed .qbin RLE bundles + automatic backup workspace recovery + unified WASD/Touch/Gamepad pointer-capture I/O (id Tech/Defold/LibGDX).`,
    aiArchitecture:
      `15Hz AI perception decimation across Swarmer/Flanker/Turret archetypes with bounded AttackTokenPool & zero-GC SoA TypedArrays (Bevy/Yuka/EnTT).`,
  };

  const recommendedRuntimeOverrides: Partial<GameRuntimeConfig> = {
    activeDnaSummary: topMatchedEngines.slice(0, 4).map((m) => `${m.engine.name} (${m.fitScore}%)`),
    mechanicsTags: wantNarrative
      ? ['branching-lore', 'dash-parry-hitstop', 'coyote-jump']
      : wantRacing
        ? ['drift-boost', 'speed-gates', 'camera-fov-pulse']
        : ['dash-parry-hitstop', 'coyote-jump', '15hz-ai-tokens'],
  };

  return {
    researchId: `res100-${dimensionMode}-${targetDeviceMode}`,
    promptQuery: prompt,
    targetDeviceMode,
    dimensionMode,
    enginesScanned: TOP_100_GAME_ENGINES.length,
    topMatchedEngines,
    synthesizedCraftPillars,
    compatibleAdapters: UNIVERSAL_ASSET_ADAPTERS,
    efficiencyGainSummary: `Synthesized ${TOP_100_GAME_ENGINES.length} engines -> Top 5 (${topNames}) for ${targetDeviceMode}: <=35 Draw Calls, <=280MB RAM, zero-GC SoA runtime.`,
    recommendedRuntimeOverrides,
    generatedAt: new Date().toISOString(),
  };
}
