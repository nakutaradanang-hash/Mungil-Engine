export type ReferenceDomainId =
  | 'html_web_game'
  | 'gl_mesh_vertex_quad'
  | 'sprite_tile_pixel_webp'
  | 'isometric_voxel_2d_3d'
  | 'art_drawing_sculptor_cad'
  | 'audio_video_procedural'
  | 'bytecode_binary_lang'
  | 'hud_camera_scene'
  | 'genre_physics_moves_control'
  | 'ai_llm_mcp_agent';

export interface ReferenceKnowledgeEntry {
  id: string;
  domain: ReferenceDomainId;
  domainLabel: string;
  title: string;
  repoOrSource: string;
  url: string;
  license: string;
  keywords: string[];
  engineApplication: string;
  snippetSummary: string;
}

export const REFERENCE_DOMAIN_TABS: Array<{ id: ReferenceDomainId | 'all'; label: string }> = [
  { id: 'all', label: 'All Domains' },
  { id: 'gl_mesh_vertex_quad', label: 'GL / Mesh / Vertex / Quad' },
  { id: 'sprite_tile_pixel_webp', label: 'Sprite / Tile / Pixel / WebP' },
  { id: 'isometric_voxel_2d_3d', label: 'Isometric / Voxel / 2D / 3D' },
  { id: 'art_drawing_sculptor_cad', label: 'Art / Lukis / Sculptor / CAD' },
  { id: 'audio_video_procedural', label: 'Audio / Video / Procedural' },
  { id: 'bytecode_binary_lang', label: 'Bytecode / Binary / Lang' },
  { id: 'hud_camera_scene', label: 'HUD / Camera / Scene' },
  { id: 'genre_physics_moves_control', label: 'Genre / Physics / Moves / Control' },
  { id: 'html_web_game', label: 'HTML / Web Game / Assets' },
  { id: 'ai_llm_mcp_agent', label: 'AI / LLM / MCP / Agent' },
];

export const MULTI_DOMAIN_REFERENCE_LIBRARY: ReferenceKnowledgeEntry[] = [
  // 1. HTML / Web Game / Assets
  {
    id: 'ref_littlejs_html_game',
    domain: 'html_web_game',
    domainLabel: 'HTML / Web Game / Assets',
    title: 'LittleJS Zero-Dependency WebGL2 Game Runtime',
    repoOrSource: 'KilledByAPixel/LittleJS',
    url: 'https://github.com/KilledByAPixel/LittleJS',
    license: 'MIT',
    keywords: ['html game', 'web game', 'assets', 'free source code', '2d', 'audio'],
    engineApplication: 'Micro-footprint standalone HTML5 game runtime & sprite batcher under 15KB.',
    snippetSummary: 'Fixed-timestep RAF accumulator + single WebGL2 quad batcher + ZzFX sound synthesis.',
  },
  {
    id: 'ref_kontra_web_game',
    domain: 'html_web_game',
    domainLabel: 'HTML / Web Game / Assets',
    title: 'Kontra.js Modular HTML5 Game Micro-Library',
    repoOrSource: 'straker/kontra',
    url: 'https://github.com/straker/kontra',
    license: 'MIT',
    keywords: ['html game', 'web game', 'sprite', 'tile', 'pool', 'free source code'],
    engineApplication: 'Object pool & tree-shakeable HTML5 export template for low-end mobile WebViews.',
    snippetSummary: 'Zero-GC SpritePool + GameLoop + Quadtree broadphase collision.',
  },
  {
    id: 'ref_phaser_examples',
    domain: 'html_web_game',
    domainLabel: 'HTML / Web Game / Assets',
    title: 'Phaser 3 HTML5 Genre & Scene Boilerplates',
    repoOrSource: 'photonstorm/phaser3-examples',
    url: 'https://github.com/photonstorm/phaser3-examples',
    license: 'MIT',
    keywords: ['html game', 'web game', 'genre', 'scene', 'assets', 'tile'],
    engineApplication: 'Reference patterns for platformer, racing, RPG, and tactical scene transitions.',
    snippetSummary: 'Scene lifecycle boot/preload/create/update + input key buffering.',
  },
  {
    id: 'ref_kenney_cc0_assets',
    domain: 'html_web_game',
    domainLabel: 'HTML / Web Game / Assets',
    title: 'Kenney CC0 Modular 2D/3D/Audio Game Asset Standards',
    repoOrSource: 'KenneyNL/Starter-Kit-3D-Platformer',
    url: 'https://github.com/KenneyNL/Starter-Kit-3D-Platformer',
    license: 'CC0-1.0',
    keywords: ['assets', '3d', 'platformer', 'free source code', 'cc0', 'godot'],
    engineApplication: 'Clean silhouette modular kitbashing proportions & normalized origin pivots.',
    snippetSummary: '1m unit grid snap, centered bottom pivots, flat-shaded PBR palettes.',
  },

  // 2. GL / Mesh / Vertex / Quad
  {
    id: 'ref_twgl_webgl',
    domain: 'gl_mesh_vertex_quad',
    domainLabel: 'GL / Mesh / Vertex / Quad',
    title: 'TWGL Minimalist WebGL Buffer & Vertex Array Helpers',
    repoOrSource: 'greggman/twgl.js',
    url: 'https://github.com/greggman/twgl.js',
    license: 'MIT',
    keywords: ['gl', 'mesh', 'vertex', 'quad', 'shader', 'webgl'],
    engineApplication: 'Zero-overhead VAO/VBO quad & instanced vertex attribute streaming.',
    snippetSummary: 'Pre-allocated Float32Array vertex buffers + uniform block caching.',
  },
  {
    id: 'ref_three_mesh_bvh',
    domain: 'gl_mesh_vertex_quad',
    domainLabel: 'GL / Mesh / Vertex / Quad',
    title: 'three-mesh-bvh Spatial Triangle Acceleration',
    repoOrSource: 'gkjohnson/three-mesh-bvh',
    url: 'https://github.com/gkjohnson/three-mesh-bvh',
    license: 'MIT',
    keywords: ['gl', 'mesh', 'vertex', '3d', 'physics', 'collision'],
    engineApplication: 'Sub-millisecond mesh raycasting & character capsule bounds on complex geometry.',
    snippetSummary: 'SAH BVH tree over indexed BufferGeometry triangles without per-frame allocations.',
  },
  {
    id: 'ref_meshoptimizer',
    domain: 'gl_mesh_vertex_quad',
    domainLabel: 'GL / Mesh / Vertex / Quad',
    title: 'meshoptimizer Vertex Cache, Overdraw & LOD Simplifier',
    repoOrSource: 'zeux/meshoptimizer',
    url: 'https://github.com/zeux/meshoptimizer',
    license: 'MIT',
    keywords: ['mesh', 'vertex', 'quad', 'lod', 'gl', '3d'],
    engineApplication: 'Enforces <15K tris per mesh & Nanite-style cluster LOD decimation for mobile GPUs.',
    snippetSummary: 'meshopt_simplify + vertex cache post-transform optimization + quantized indices.',
  },
  {
    id: 'ref_earcut_quad',
    domain: 'gl_mesh_vertex_quad',
    domainLabel: 'GL / Mesh / Vertex / Quad',
    title: 'Mapbox Earcut Polygon & Quad Triangulation',
    repoOrSource: 'mapbox/earcut',
    url: 'https://github.com/mapbox/earcut',
    license: 'ISC',
    keywords: ['quad', 'vertex', 'mesh', 'gl', 'prosedural'],
    engineApplication: 'Triangulates procedural floor plates, sanctuary plinths, and CAD extruded contours.',
    snippetSummary: 'Zero-dependency ear-clipping triangulation returning compact triangle indices.',
  },

  // 3. Sprite / Tile / Pixel / WebP
  {
    id: 'ref_pixi_tilemap',
    domain: 'sprite_tile_pixel_webp',
    domainLabel: 'Sprite / Tile / Pixel / WebP',
    title: 'PixiJS GPU-Batched Sprite & Tilemap Atlas Renderer',
    repoOrSource: 'pixijs/tilemap',
    url: 'https://github.com/pixijs/tilemap',
    license: 'MIT',
    keywords: ['sprite', 'tile', 'pixel', 'webp', '2d', 'atlas'],
    engineApplication: 'Packs 512x512 sprite atlases + UV rectangles into single GPU texture bind.',
    snippetSummary: 'Shelf-packed tile atlas coordinates (u, v, w, h) avoiding texture switches.',
  },
  {
    id: 'ref_libwebp_squoosh',
    domain: 'sprite_tile_pixel_webp',
    domainLabel: 'Sprite / Tile / Pixel / WebP',
    title: 'GoogleChromeLabs Squoosh / libwebp Lossless Pixel Atlas',
    repoOrSource: 'GoogleChromeLabs/squoosh',
    url: 'https://github.com/GoogleChromeLabs/squoosh',
    license: 'Apache-2.0',
    keywords: ['webp', 'pixel', 'sprite', 'image', 'assets'],
    engineApplication: 'Encodes lossless crisp-edge WebP sprite sheets & mipmaps for Virtual Texturing.',
    snippetSummary: 'Browser canvas.toDataURL("image/webp") + quantized RGBA palette compression.',
  },
  {
    id: 'ref_lospec_pixel_ramps',
    domain: 'sprite_tile_pixel_webp',
    domainLabel: 'Sprite / Tile / Pixel / WebP',
    title: 'Hue-Shifted Pixel Art Ramp & Outline Theory',
    repoOrSource: 'aseprite/aseprite',
    url: 'https://github.com/aseprite/aseprite',
    license: 'EULA/Source',
    keywords: ['pixel', 'sprite', 'art', 'drawing', 'lukis'],
    engineApplication: 'Powers Pixel Sprite v6 5-tone hue shifting (cool shadows, warm highlights, clean silhouette).',
    snippetSummary: 'Pixel-perfect 1px selective outline + Loomis 5-eye face grid + catchlight iris.',
  },

  // 4. Isometric / Voxel / 2D / 3D
  {
    id: 'ref_redblob_isometric',
    domain: 'isometric_voxel_2d_3d',
    domainLabel: 'Isometric / Voxel / 2D / 3D',
    title: 'Red Blob Games Isometric & Hexagonal Projection Math',
    repoOrSource: 'redblobgames/grids',
    url: 'https://github.com/redblobgames/grids',
    license: 'CC0-1.0',
    keywords: ['isometric', 'tile', '2d', '2.5d', 'camera perspektif'],
    engineApplication: 'Canonical 2:1 diamond iso projection & OrthographicCamera 35.264° elevation.',
    snippetSummary: 'screenX = (col - row) * tw/2; screenY = (col + row) * th/2; inverse matrix pick.',
  },
  {
    id: 'ref_divine_voxel',
    domain: 'isometric_voxel_2d_3d',
    domainLabel: 'Isometric / Voxel / 2D / 3D',
    title: 'Divine Voxel Engine Greedy Meshing & AO Chunks',
    repoOrSource: 'DivineVoxelEngine/DivineVoxelEngine',
    url: 'https://github.com/DivineVoxelEngine/DivineVoxelEngine',
    license: 'MIT',
    keywords: ['voxel', '3d', 'mesh', 'quad', 'prosedural'],
    engineApplication: 'Merges coplanar voxel faces into minimal quads and bakes vertex ambient occlusion.',
    snippetSummary: '16x16x16 Uint16Array chunk slab + hidden-face culling + greedy quad merge.',
  },
  {
    id: 'ref_zdog_pseudo3d',
    domain: 'isometric_voxel_2d_3d',
    domainLabel: 'Isometric / Voxel / 2D / 3D',
    title: 'Zdog Designer-Friendly 2.5D/Pseudo-3D Vector Stacking',
    repoOrSource: 'metafizzy/zdog',
    url: 'https://github.com/metafizzy/zdog',
    license: 'MIT',
    keywords: ['pseudo 3d', '2.5d', 'isometric', 'art', '3d'],
    engineApplication: 'Rounded capsule/torus silhouettes & Z-sorted pseudo-3D rendering.',
    snippetSummary: 'Transform hierarchy rotation + painter-sort depth rendering for crisp silhouettes.',
  },

  // 5. Art / Drawing / Lukis / Sculptor / CAD
  {
    id: 'ref_sculptgl_sculptor',
    domain: 'art_drawing_sculptor_cad',
    domainLabel: 'Art / Lukis / Sculptor / CAD',
    title: 'SculptGL WebGL Digital Sculpting & Dynamic Topology',
    repoOrSource: 'stephomi/sculptgl',
    url: 'https://github.com/stephomi/sculptgl',
    license: 'MIT',
    keywords: ['sculptor', '3d', 'mesh', 'art', 'gl', 'vertex'],
    engineApplication: 'Half-edge mesh subdivision, Laplacian smoothing, and vertex normal sculpting.',
    snippetSummary: 'Octree spatial brush selection + symmetric mirror plane + dynamic triangle tessellation.',
  },
  {
    id: 'ref_manifold_cad',
    domain: 'art_drawing_sculptor_cad',
    domainLabel: 'Art / Lukis / Sculptor / CAD',
    title: 'Manifold 3D Watertight CAD Boolean & Extrusion Kernel',
    repoOrSource: 'elalish/manifold',
    url: 'https://github.com/elalish/manifold',
    license: 'Apache-2.0',
    keywords: ['cad', '3d', 'mesh', 'vertex', 'prosedural'],
    engineApplication: 'Guarantees watertight 2-manifold architectural ruins, bevels, and CSG gate cutouts.',
    snippetSummary: 'Exact CSG Union/Difference/Intersection preserving valid outward surface normals.',
  },
  {
    id: 'ref_replicad_jscad',
    domain: 'art_drawing_sculptor_cad',
    domainLabel: 'Art / Lukis / Sculptor / CAD',
    title: 'OpenJSCAD / Replicad Parametric CAD Modeling in TypeScript',
    repoOrSource: 'jscad/OpenJSCAD.org',
    url: 'https://github.com/jscad/OpenJSCAD.org',
    license: 'MIT',
    keywords: ['cad', '3d', 'prosedural', 'mesh', 'sculptor'],
    engineApplication: 'Code-first parametric architectural columns, arches, and mechanical chassis.',
    snippetSummary: '2D sketch -> extrudeLinear / revolve -> fillet edges -> export glTF/OBJ.',
  },
  {
    id: 'ref_perfect_freehand_lukis',
    domain: 'art_drawing_sculptor_cad',
    domainLabel: 'Art / Lukis / Sculptor / CAD',
    title: 'Perfect-Freehand & Rough.js Expressive Ink/Lukis Strokes',
    repoOrSource: 'steveruizok/perfect-freehand',
    url: 'https://github.com/steveruizok/perfect-freehand',
    license: 'MIT',
    keywords: ['drawing', 'lukis', 'art', '2d', 'sprite'],
    engineApplication: 'Pressure-tapered ink contours and organic brushstroke curves for 2D/UI art.',
    snippetSummary: 'Catmull-Rom stroke thinning + variable pressure polygon ribbon generation.',
  },

  // 6. Audio / Video / Procedural
  {
    id: 'ref_zzfx_procedural_sfx',
    domain: 'audio_video_procedural',
    domainLabel: 'Audio / Video / Procedural',
    title: 'ZzFX Micro Procedural Sound Effects Synthesizer',
    repoOrSource: 'KilledByAPixel/ZzFX',
    url: 'https://github.com/KilledByAPixel/ZzFX',
    license: 'MIT',
    keywords: ['audio', 'sfx', 'prosedural', 'music', 'html game'],
    engineApplication: 'Generates 0-KB jump, dash-parry, shard chime, and UI click waveforms in WebAudio.',
    snippetSummary: '20-parameter ADSR + pitch slide + frequency modulation oscillator buffer.',
  },
  {
    id: 'ref_theatre_video_cam',
    domain: 'audio_video_procedural',
    domainLabel: 'Audio / Video / Procedural',
    title: 'Theatre.js & CCapture Deterministic 3D Video Sequencer',
    repoOrSource: 'theatre-js/theatre',
    url: 'https://github.com/theatre-js/theatre',
    license: 'Apache-2.0',
    keywords: ['video', 'camera perspektif', '3d', 'animasi', 'scene'],
    engineApplication: 'Keyframe camera rails & deterministic MediaRecorder WebM trailer capture.',
    snippetSummary: 'Bezier curve keyframe tracks driving Three.js camera rig & exposure.',
  },
  {
    id: 'ref_wfc_procedural',
    domain: 'audio_video_procedural',
    domainLabel: 'Audio / Video / Procedural',
    title: 'WaveFunctionCollapse Constraint-Based Level Synthesis',
    repoOrSource: 'mxgmn/WaveFunctionCollapse',
    url: 'https://github.com/mxgmn/WaveFunctionCollapse',
    license: 'MIT',
    keywords: ['prosedural', 'generator', 'scene', 'tile', '2d', '3d'],
    engineApplication: 'Guarantees connected walkable corridors & non-overlapping arena layouts per seed.',
    snippetSummary: 'Lowest-entropy cell collapse + adjacency socket propagation.',
  },

  // 7. Bytecode / Binary / Programming Language
  {
    id: 'ref_wasm_binaryen',
    domain: 'bytecode_binary_lang',
    domainLabel: 'Bytecode / Binary / Lang',
    title: 'Binaryen / Wasm Spec Compact Typed Bytecode Architecture',
    repoOrSource: 'WebAssembly/binaryen',
    url: 'https://github.com/WebAssembly/binaryen',
    license: 'Apache-2.0',
    keywords: ['byte code', 'binary programming', 'language', 'engine'],
    engineApplication: 'Models QolbuVM v13 8-byte fixed instruction encoding, CRC32 seal & dead-code stripping.',
    snippetSummary: 'Fixed-width opcode dispatch + register-file SoA + peephole constant folding.',
  },
  {
    id: 'ref_crafting_interpreters_vm',
    domain: 'bytecode_binary_lang',
    domainLabel: 'Bytecode / Binary / Lang',
    title: 'Bytecode VM & Single-Pass Assembler Design',
    repoOrSource: 'munificent/craftinginterpreters',
    url: 'https://github.com/munificent/craftinginterpreters',
    license: 'MIT',
    keywords: ['byte code', 'binary programming', 'language', 'logic'],
    engineApplication: 'Powers QASM assembler, label resolution, jump bounds checking, and 64-cycle watchdog.',
    snippetSummary: 'Two-pass label table + bounds-checked jump targets + zero-alloc register machine.',
  },
  {
    id: 'ref_flatbuffers_binary',
    domain: 'bytecode_binary_lang',
    domainLabel: 'Bytecode / Binary / Lang',
    title: 'FlatBuffers Zero-Copy Binary Serialization Layout',
    repoOrSource: 'google/flatbuffers',
    url: 'https://github.com/google/flatbuffers',
    license: 'Apache-2.0',
    keywords: ['binary programming', 'byte code', 'assets', 'mobile'],
    engineApplication: 'Inspires .qbin RLE + CRC32 aligned binary header for instant mobile load.',
    snippetSummary: 'Aligned little-endian DataView header + payload CRC32 integrity verification.',
  },

  // 8. HUD / Camera Perspektif / Scene
  {
    id: 'ref_camera_controls_three',
    domain: 'hud_camera_scene',
    domainLabel: 'HUD / Camera / Scene',
    title: 'camera-controls Smooth Damped Perspective & Ortho Rig',
    repoOrSource: 'yomotsu/camera-controls',
    url: 'https://github.com/yomotsu/camera-controls',
    license: 'MIT',
    keywords: ['camera perspektif', '3d', 'scene', 'control', 'isometric'],
    engineApplication: 'Exponential-damped third-person, first-person, isometric & cinematic orbit cameras.',
    snippetSummary: 'Frame-rate-independent damp(1 - exp(-lambda * dt)) smoothing + FOV transition.',
  },
  {
    id: 'ref_game_ui_hud_85',
    domain: 'hud_camera_scene',
    domainLabel: 'HUD / Camera / Scene',
    title: 'Minimal Diegetic HUD & 44px Mobile Touch Ergonomics',
    repoOrSource: 'nipplejs/nipplejs',
    url: 'https://github.com/nipplejs/nipplejs',
    license: 'MIT',
    keywords: ['HUD', 'control', 'mobile', 'ui', 'scene'],
    engineApplication: 'Maintains >=85% unobstructed 3D viewport while enforcing >=44px touch targets.',
    snippetSummary: 'Corner-anchored tabular-nums HUD + virtual thumbstick + pointer capture.',
  },

  // 9. Genre / Physics / Mechanics / Moves / Control
  {
    id: 'ref_celeste_feel_moves',
    domain: 'genre_physics_moves_control',
    domainLabel: 'Genre / Physics / Moves / Control',
    title: 'Celeste-Style Coyote Time, Jump Buffering & Hitstop',
    repoOrSource: 'NoelFB/Celeste',
    url: 'https://github.com/NoelFB/Celeste',
    license: 'Reference',
    keywords: ['mekanik', 'moves', 'physics', 'control', 'genre'],
    engineApplication: '100ms coyote time, 100ms jump input buffer, apex hang-time, and 40ms parry hitstop.',
    snippetSummary: 'coyoteTimer > 0 && jumpBuffer > 0 triggers responsive jump; freezeTimer pauses step for juice.',
  },
  {
    id: 'ref_rapier_physics',
    domain: 'genre_physics_moves_control',
    domainLabel: 'Genre / Physics / Moves / Control',
    title: 'Rapier & SAT Deterministic Collision / Character Moves',
    repoOrSource: 'dimforge/rapier.js',
    url: 'https://github.com/dimforge/rapier.js',
    license: 'Apache-2.0',
    keywords: ['physics', 'mekanik', 'moves', 'control', '3d', '2d'],
    engineApplication: 'Deterministic kinematic character controller, Circle-vs-AABB slide & dash impulse.',
    snippetSummary: 'Fixed-dt position integration + penetration normal push-out + continuous sweep.',
  },
  {
    id: 'ref_yuka_ai_moves',
    domain: 'genre_physics_moves_control',
    domainLabel: 'Genre / Physics / Moves / Control',
    title: 'Yuka Autonomous Steering, Flank & Tactical Moves',
    repoOrSource: 'Mugen87/yuka',
    url: 'https://github.com/Mugen87/yuka',
    license: 'MIT',
    keywords: ['ai', 'mekanik', 'moves', 'genre', 'behavior'],
    engineApplication: 'Powers 15Hz enemy Swarmer, Flanker & Turret behaviors with bounded AttackTokenPool.',
    snippetSummary: 'Seek + Arrive + Separation steering updated at 15Hz decimated tick.',
  },

  // 10. AI / LLM / MCP / Agent
  {
    id: 'ref_mcp_ts_sdk',
    domain: 'ai_llm_mcp_agent',
    domainLabel: 'AI / LLM / MCP / Agent',
    title: 'Model Context Protocol Typed Tool & Resource Server',
    repoOrSource: 'modelcontextprotocol/typescript-sdk',
    url: 'https://github.com/modelcontextprotocol/typescript-sdk',
    license: 'MIT',
    keywords: ['mcp', 'agent', 'ai', 'llm', 'generator'],
    engineApplication: 'Typed GDD, Asset, Logic & Master Controller protocol envelopes with schema checks.',
    snippetSummary: 'JSON-RPC correlationId + deterministic tool contract validation + error envelopes.',
  },
  {
    id: 'ref_langgraph_orchestrator',
    domain: 'ai_llm_mcp_agent',
    domainLabel: 'AI / LLM / MCP / Agent',
    title: 'LangGraph Stateful Multi-Agent Cyclic Feedback Graph',
    repoOrSource: 'langchain-ai/langgraphjs',
    url: 'https://github.com/langchain-ai/langgraphjs',
    license: 'MIT',
    keywords: ['agent', 'ai', 'llm', 'generator', 'mcp'],
    engineApplication: 'Drives Master Orchestration Controller state consistency & QA validation feedback loops.',
    snippetSummary: 'StateGraph nodes (GDD -> Asset -> Logic -> QA) with conditional repair edge.',
  },
  {
    id: 'ref_web_llm_local',
    domain: 'ai_llm_mcp_agent',
    domainLabel: 'AI / LLM / MCP / Agent',
    title: 'WebLLM Quantized Zero-Server Browser Inference Patterns',
    repoOrSource: 'mlc-ai/web-llm',
    url: 'https://github.com/mlc-ai/web-llm',
    license: 'Apache-2.0',
    keywords: ['llm', 'ai', 'generator', 'agent', 'web'],
    engineApplication: 'Thompson-UCB1 local prompt synthesizer delivering sub-3ms deterministic blueprints.',
    snippetSummary: 'Zero-key quantized local intent router + self-learning knowledge pruning.',
  },
];

export function searchReferenceLibrary(
  query: string,
  domain: ReferenceDomainId | 'all' = 'all'
): ReferenceKnowledgeEntry[] {
  const q = query.trim().toLowerCase();
  return MULTI_DOMAIN_REFERENCE_LIBRARY.filter((entry) => {
    if (domain !== 'all' && entry.domain !== domain) return false;
    if (!q) return true;
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.repoOrSource.toLowerCase().includes(q) ||
      entry.domainLabel.toLowerCase().includes(q) ||
      entry.engineApplication.toLowerCase().includes(q) ||
      entry.snippetSummary.toLowerCase().includes(q) ||
      entry.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });
}
