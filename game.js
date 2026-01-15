// ===========================================
// MOUTH DREAM - Three.js + Ammo.js Rope Game
// ===========================================

// Debug options
const DEBUG = {
    showPhysicsRope: false,      // Show the raw physics line
    showHelpers: false,          // Show axis helpers
    orbitControls: false,        // Disable - conflicts with rope grabbing
    logGrabState: false,         // Log grab/release events
    showGUI: false              // Show placement GUI (turn on to tweak)
};

// PSX effect settings
const PSX_ENABLED = true;
const PSX_RESOLUTION = { width: 640, height: 480 };  // Classic PS1 resolution

// Game state
let physicsWorld;
let scene, camera, renderer;
let composer;  // Post-processing composer
let clock;
let handCursor;
let isGrabbing = false;
let mousePos = { x: 0, y: 0 };
let mouse3D = new THREE.Vector3();
let raycaster = new THREE.Raycaster();

// Game progress
let gameStarted = false;
let gameCompleted = false;
let gameStartTime = 0;
let gameElapsedTime = 0;
let ropeProgress = 0;  // 0 to 1

// Screen effects
let screenShakeIntensity = 0;
let baseFOV = 60;
let targetFOV = 60;
const cameraBasePosition = new THREE.Vector3();

// UI Elements
let timerElement;
let progressBar;
let progressText;
let winScreen;
let finalTimeElement;
let titleScreen;
let scissorsPrompt;
let startSound;
let musicStarted = false;  // Track if music has started (should only start once)

// Head model
let headModel = null;

// Background library
let libraryModel = null;

// Ground plane
let groundMesh;
const GROUND_Y = -0.5;  // Y position of ground (below feet area)

// GUI
let gui;
const guiParams = {
    // Rope anchor (mouth position)
    ropeX: -0.17,
    ropeY: 1.60,
    ropeZ: 0.05,

    // Head model
    headX: 0,
    headY: 0.70,
    headZ: 0,
    headScale: 5.80,
    headRotY: 0,

    // Rope geometry
    ropeRadius: 0.01,

    // Rope shader parameters (tuned values)
    strandCount: 8,
    twistRate: 4.0,
    fiberDensity: 10.0,
    fiberStrength: 1.0,
    baseColorHex: '#d4b896',
    darkColorHex: '#4e3e2d',

    // Camera
    camX: 0,
    camY: 1.60,
    camZ: 3.70,

    // 3D Hand
    handScale: 0.38,
    handRotX: -0.1,
    handRotY: -3.142,
    handRotZ: -1.2,
    handOffsetX: 0,
    handOffsetY: 0,
    handOffsetZ: 0.3,

    // Library background
    libraryX: -1.1,
    libraryY: -3.1,
    libraryZ: -12.1,
    libraryScale: 1.44,
    libraryRotY: -0.65,

    // Scissors
    scissorsX: -2.40,
    scissorsY: 1.60,
    scissorsZ: 0.00,
    scissorsScale: 0.22,
    scissorsRotX: -1.05,
    scissorsRotY: 0,
    scissorsRotZ: 0.785,
    scissorsVisible: false,  // Toggle to test without pulling rope
    testScissorsAnim: function() {
        console.log('Test animation clicked!');

        if (scissorsAction && scissorsModel) {
            // Make sure scissors are visible
            scissorsModel.visible = true;
            scissorsVisible = true;
            scissorsCutting = true;  // This stops rotation without following mouse
            scissorsGrabbed = false;

            if (scissorsMaterial && Array.isArray(scissorsMaterial)) {
                scissorsMaterial.forEach(mat => {
                    mat.opacity = 1;
                    mat.transparent = false;
                });
            }

            // Position in front of camera for testing
            scissorsModel.position.set(0, 1.6, 1.5);
            scissorsModel.rotation.set(0, 0, 0);
            scissorsModel.scale.setScalar(0.3);

            scissorsAction.reset();
            scissorsAction.play();
            console.log('Animation playing! Scissors at (0, 1.6, 1.5)');
        } else {
            console.log('Scissors not loaded yet!');
        }
    },

    // Thin Man
    thinManX: -10.0,
    thinManY: -0.70,
    thinManZ: -10.0,
    thinManScale: 1.6,
    thinManRotY: 1.4,
    thinManAnimSpeed: 0.6,
    thinManWalkSpeed: 0.4,
    thinManBoundsMin: -3.0,
    thinManBoundsMax: 3.0,

    // Actions
    logValues: function() {
        console.log('=== COPY THESE VALUES ===');
        console.log(`MOUTH_POSITION: new THREE.Vector3(${guiParams.ropeX.toFixed(2)}, ${guiParams.ropeY.toFixed(2)}, ${guiParams.ropeZ.toFixed(2)})`);
        console.log(`ROPE_RADIUS: ${guiParams.ropeRadius.toFixed(3)}`);
        console.log(`Head position: (${guiParams.headX.toFixed(2)}, ${guiParams.headY.toFixed(2)}, ${guiParams.headZ.toFixed(2)})`);
        console.log(`Head scale: ${guiParams.headScale.toFixed(2)}`);
        console.log(`Head rotationY: ${guiParams.headRotY.toFixed(2)}`);
        console.log(`Camera position: (${guiParams.camX.toFixed(2)}, ${guiParams.camY.toFixed(2)}, ${guiParams.camZ.toFixed(2)})`);
        console.log('--- Rope Shader ---');
        console.log(`strandCount: ${guiParams.strandCount}`);
        console.log(`twistRate: ${guiParams.twistRate.toFixed(1)}`);
        console.log(`fiberDensity: ${guiParams.fiberDensity.toFixed(1)}`);
        console.log(`fiberStrength: ${guiParams.fiberStrength.toFixed(2)}`);
        console.log(`baseColor: '${guiParams.baseColorHex}'`);
        console.log(`darkColor: '${guiParams.darkColorHex}'`);
        console.log('--- 3D Hand ---');
        console.log(`handScale: ${guiParams.handScale.toFixed(3)}`);
        console.log(`handRotX: ${guiParams.handRotX.toFixed(3)}`);
        console.log(`handRotY: ${guiParams.handRotY.toFixed(3)}`);
        console.log(`handRotZ: ${guiParams.handRotZ.toFixed(3)}`);
        console.log(`handOffset: (${guiParams.handOffsetX.toFixed(2)}, ${guiParams.handOffsetY.toFixed(2)}, ${guiParams.handOffsetZ.toFixed(2)})`);
        console.log('--- Library ---');
        console.log(`libraryPosition: (${guiParams.libraryX.toFixed(2)}, ${guiParams.libraryY.toFixed(2)}, ${guiParams.libraryZ.toFixed(2)})`);
        console.log(`libraryScale: ${guiParams.libraryScale.toFixed(3)}`);
        console.log(`libraryRotY: ${guiParams.libraryRotY.toFixed(3)}`);
        console.log('--- Scissors ---');
        console.log(`scissorsPosition: (${guiParams.scissorsX.toFixed(2)}, ${guiParams.scissorsY.toFixed(2)}, ${guiParams.scissorsZ.toFixed(2)})`);
        console.log(`scissorsScale: ${guiParams.scissorsScale.toFixed(3)}`);
        console.log(`scissorsRotation: (${guiParams.scissorsRotX.toFixed(3)}, ${guiParams.scissorsRotY.toFixed(3)}, ${guiParams.scissorsRotZ.toFixed(3)})`);
        console.log('--- Thin Man ---');
        console.log(`thinManPosition: (${guiParams.thinManX.toFixed(2)}, ${guiParams.thinManY.toFixed(2)}, ${guiParams.thinManZ.toFixed(2)})`);
        console.log(`thinManScale: ${guiParams.thinManScale.toFixed(3)}`);
        console.log(`thinManAnimSpeed: ${guiParams.thinManAnimSpeed.toFixed(2)}`);
        console.log(`thinManWalkSpeed: ${guiParams.thinManWalkSpeed.toFixed(2)}`);
        console.log(`thinManBounds: (${guiParams.thinManBoundsMin.toFixed(2)}, ${guiParams.thinManBoundsMax.toFixed(2)})`);
        console.log('=========================');
    }
};

// Rope
let ropeSoftBody;
let ropeMesh;
let ropePositions = [];
let ropeTexture = null;
let ropeMaterial = null;
let ropeCurrentLength = 4;   // Track actual rope length for shader
const ROPE_SEGMENTS = 150;   // More segments for longer rope
const ROPE_TOTAL_LENGTH = 30; // Total rope available (most starts hidden)
const ROPE_VISIBLE_START = 0.1; // How much hangs out initially (just 2 nodes)
const ROPE_RADIUS = 0.025;   // Thin twine

// Rope feeding system
// High-index nodes are at mouth (anchor), low-index nodes are the free end you pull
let releasedNodeCount = 0;   // How many nodes visible (counted from the END)
const FEED_THRESHOLD = 0.15; // How far to pull before more rope feeds out
const NODES_PER_FEED = 2;    // How many nodes to release at once

// ===========================================
// PROCEDURAL ROPE SHADER
// ===========================================

const RopeShader = {
    uniforms: {
        baseColor: { value: new THREE.Color(0xd4b896) },      // Light hemp/twine
        darkColor: { value: new THREE.Color(0x4e3e2d) },      // Darker fiber shadows (tuned)
        highlightColor: { value: new THREE.Color(0xf0e6d3) }, // Bright highlights
        stripeColor: { value: new THREE.Color(0x8b4513) },    // Darker stripe color
        strandCount: { value: 8.0 },                          // Number of spiral strands (tuned)
        twistRate: { value: 4.0 },                            // How tightly twisted (tuned)
        fiberDensity: { value: 10.0 },                        // Fine fiber detail density (tuned)
        fiberStrength: { value: 1.0 },                        // How visible fine fibers are (tuned)
        ropeLength: { value: 4.0 },                           // Current rope length (updated each frame)
        ambientLight: { value: 0.4 },                         // Ambient light level
        stripeSpacing: { value: 0.3 },                        // Distance between stripes (world units)
        stripeWidth: { value: 0.06 },                         // Width of each stripe
        ropeOriginY: { value: 1.60 },                         // Y position of mouth (for absolute stripe positioning)
        time: { value: 0.0 }                                  // For subtle animation
    },

    vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        varying vec3 vViewPosition;

        void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);

            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPos.xyz;

            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPosition = -mvPosition.xyz;

            gl_Position = projectionMatrix * mvPosition;
        }
    `,

    fragmentShader: `
        uniform vec3 baseColor;
        uniform vec3 darkColor;
        uniform vec3 highlightColor;
        uniform vec3 stripeColor;
        uniform float strandCount;
        uniform float twistRate;
        uniform float fiberDensity;
        uniform float fiberStrength;
        uniform float ropeLength;
        uniform float ambientLight;
        uniform float stripeSpacing;
        uniform float stripeWidth;
        uniform float ropeOriginY;
        uniform float time;

        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vWorldPosition;
        varying vec3 vViewPosition;

        // Simple hash function for noise
        float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        // Value noise
        float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f); // Smoothstep

            float a = hash(i);
            float b = hash(i + vec2(1.0, 0.0));
            float c = hash(i + vec2(0.0, 1.0));
            float d = hash(i + vec2(1.0, 1.0));

            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        // Fractal noise for fiber detail
        float fbm(vec2 p) {
            float value = 0.0;
            float amplitude = 0.5;
            for (int i = 0; i < 4; i++) {
                value += amplitude * noise(p);
                p *= 2.0;
                amplitude *= 0.5;
            }
            return value;
        }

        void main() {
            // UV coordinates
            // u = 0-1 around circumference
            // v = 0-1 along rope length
            float u = vUv.x;
            float v = vUv.y;

            // Scale v by actual rope length for consistent twist regardless of stretch
            float alongRope = v * ropeLength;

            // Angle around the rope (0 to 2*PI)
            float theta = u * 6.28318;

            // === MAIN SPIRAL STRANDS ===
            // Each strand spirals around the rope as it goes along
            float spiralAngle = theta + alongRope * twistRate;

            // Create multiple strands with soft falloff
            float strands = 0.0;
            for (int i = 0; i < 6; i++) {
                if (float(i) >= strandCount) break;
                float strandOffset = float(i) * (6.28318 / strandCount);
                float strandPhase = spiralAngle + strandOffset;

                // Soft strand shape (raised cosine)
                float strandShape = cos(strandPhase) * 0.5 + 0.5;
                strandShape = pow(strandShape, 1.5); // Sharpen slightly
                strands += strandShape;
            }
            strands /= strandCount; // Normalize

            // === FINE FIBER DETAIL ===
            // Smaller fibers that follow the twist
            vec2 fiberUV = vec2(u * 3.0, alongRope * fiberDensity);
            float fineNoise = fbm(fiberUV);

            // Fibers aligned with strand direction
            float fiberAngle = spiralAngle * 2.0;
            vec2 fiberDir = vec2(cos(fiberAngle), sin(fiberAngle));
            float alignedFibers = fbm(fiberUV + fiberDir * alongRope * 0.5);

            float fibers = mix(fineNoise, alignedFibers, 0.6) * fiberStrength;

            // === STRAND DEPTH / SHADOW ===
            // Valleys between strands are darker
            float strandDepth = 1.0 - strands;
            float shadow = strandDepth * 0.4;

            // === COMBINE COLORS ===
            // Base strand coloring
            vec3 color = mix(darkColor, baseColor, strands);

            // Add fiber variation
            color = mix(color, darkColor, fibers * (1.0 - strands));
            color = mix(color, highlightColor, fibers * strands * 0.3);

            // === SIMPLE LIGHTING ===
            vec3 viewDir = normalize(vViewPosition);
            vec3 normal = normalize(vNormal);

            // Fake directional light from upper right
            vec3 lightDir = normalize(vec3(0.5, 1.0, 0.7));
            float NdotL = max(dot(normal, lightDir), 0.0);

            // Rim lighting for that fuzzy rope edge
            float rim = 1.0 - max(dot(viewDir, normal), 0.0);
            rim = pow(rim, 2.0) * 0.3;

            // Combine lighting
            float lighting = ambientLight + NdotL * 0.6 + rim;
            color *= lighting;

            // Subtle highlight on top of strands
            color += highlightColor * strands * rim * 0.5;

            // === HORIZONTAL STRIPE MARKERS ===
            // Use world Y position relative to mouth - stripes stay fixed in space
            // so as rope moves through mouth, you see stripes "coming out"
            float distFromMouth = ropeOriginY - vWorldPosition.y;

            // Only show stripes below the mouth (positive distance = below)
            if (distFromMouth > 0.0) {
                // Calculate stripe pattern based on distance
                float stripePhase = mod(distFromMouth, stripeSpacing);
                float stripe = smoothstep(0.0, stripeWidth * 0.3, stripePhase)
                             * (1.0 - smoothstep(stripeWidth * 0.7, stripeWidth, stripePhase));

                // Blend stripe color
                color = mix(color, stripeColor * lighting, stripe * 0.7);
            }

            gl_FragColor = vec4(color, 1.0);
        }
    `
};

// Mouth position - tuned to model
const MOUTH_POSITION = new THREE.Vector3(-0.17, 1.60, 0.05);

// ===========================================
// PSX POST-PROCESSING SHADER
// ===========================================

const PSXShader = {
    uniforms: {
        tDiffuse: { value: null },
        resolution: { value: new THREE.Vector2(PSX_RESOLUTION.width, PSX_RESOLUTION.height) },
        colorDepth: { value: 32.0 },  // Color levels per channel (PS1 had ~32)
        ditherStrength: { value: 0.5 },
        time: { value: 0.0 }
    },

    vertexShader: `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,

    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 resolution;
        uniform float colorDepth;
        uniform float ditherStrength;
        uniform float time;

        varying vec2 vUv;

        // 4x4 Bayer dithering matrix
        float bayer4x4(vec2 pos) {
            int x = int(mod(pos.x, 4.0));
            int y = int(mod(pos.y, 4.0));

            int index = x + y * 4;

            // Bayer matrix values (0-15) normalized to 0-1
            float matrix[16];
            matrix[0]  =  0.0/16.0; matrix[1]  =  8.0/16.0; matrix[2]  =  2.0/16.0; matrix[3]  = 10.0/16.0;
            matrix[4]  = 12.0/16.0; matrix[5]  =  4.0/16.0; matrix[6]  = 14.0/16.0; matrix[7]  =  6.0/16.0;
            matrix[8]  =  3.0/16.0; matrix[9]  = 11.0/16.0; matrix[10] =  1.0/16.0; matrix[11] =  9.0/16.0;
            matrix[12] = 15.0/16.0; matrix[13] =  7.0/16.0; matrix[14] = 13.0/16.0; matrix[15] =  5.0/16.0;

            // Return matrix value
            for (int i = 0; i < 16; i++) {
                if (i == index) return matrix[i];
            }
            return 0.0;
        }

        void main() {
            // Sample at low resolution (pixelate)
            vec2 pixelPos = floor(vUv * resolution);
            vec2 pixelUv = (pixelPos + 0.5) / resolution;

            vec4 color = texture2D(tDiffuse, pixelUv);

            // Apply dithering before color reduction
            float dither = bayer4x4(pixelPos) - 0.5;
            color.rgb += dither * ditherStrength / colorDepth;

            // Reduce color depth (posterize)
            color.rgb = floor(color.rgb * colorDepth + 0.5) / colorDepth;

            // Slight color shift for that CRT feel
            color.r = floor(color.r * (colorDepth - 1.0) + 0.5) / (colorDepth - 1.0);

            gl_FragColor = color;
        }
    `
};

// Grab mechanics
let grabNode = null;           // Which rope node we're grabbing
let grabBody = null;           // Kinematic body for dragging
let grabConstraint = null;
const GRAB_DISTANCE = 0.5;     // How close to rope to grab

// Ammo.js helpers
let tmpTrans;
let tmpVec3;
let tmpVec3_2;

// Hand cursor states (emoji fallback)
const HAND_OPEN = '🤏';      // Pinching hand open-ish
const HAND_CLOSED = '✊';    // Closed fist / grabbing

// 3D Hand model
let handModel = null;
let handMixer = null;
let handAction = null;
const HAND_USE_3D = true;    // Toggle between 3D hand and emoji

// Scissors
let scissorsModel = null;
let scissorsMixer = null;
let scissorsAction = null;
let scissorsMaterial = null;  // Reference for fade effect
let scissorsVisible = false;
let scissorsGrabbed = false;
let scissorsCutting = false;
let scissorsAppearTime = 0;  // When scissors appeared (for fade-in)
const SCISSORS_FADE_DURATION = 1.5;  // Seconds to fade in
const CUT_DISTANCE = 0.3;  // How close to mouth to trigger cut

// Thin Man character
let thinManModel = null;
let thinManMixer = null;
let thinManAction = null;
let thinManWalkDirection = 1;  // 1 = walking right, -1 = walking left

// Rope pull sounds
let ropeSounds = [];
let longRopeSound = null;  // rope_pull_04 for long pulls
let currentRopeSound = null;
let lastRopeSoundIndex = -1;
let pullStartTime = 0;
let isPulling = false;
const LONG_PULL_THRESHOLD = 1.5;  // seconds before switching to long pull sound

// ===========================================
// INITIALIZATION
// ===========================================

// Ammo is already loaded and initialized by index.html
// Start the game immediately
init();
animate();

function init() {
    // Hide loading
    document.getElementById('loading').classList.add('hidden');

    // Ammo temp objects
    tmpTrans = new Ammo.btTransform();
    tmpVec3 = new Ammo.btVector3();
    tmpVec3_2 = new Ammo.btVector3();

    // Scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a1a);

    // Camera
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(guiParams.camX, guiParams.camY, guiParams.camZ);
    camera.lookAt(0, guiParams.ropeY, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: !PSX_ENABLED });  // No AA for PSX look
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(PSX_ENABLED ? 1 : Math.min(window.devicePixelRatio, 2));
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // PSX post-processing
    if (PSX_ENABLED) {
        setupPSXPostProcessing();
    }

    // Clock
    clock = new THREE.Clock();

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 7);
    scene.add(directionalLight);

    // Debug helpers
    if (DEBUG.showHelpers) {
        const axesHelper = new THREE.AxesHelper(2);
        scene.add(axesHelper);
    }

    // Orbit controls for debugging
    if (DEBUG.orbitControls) {
        const controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
    }

    // Setup physics world
    setupPhysics();

    // Load rope texture then create rope
    loadRopeTexture();

    // Create the rope
    createRope();

    // Load the library background
    loadLibraryModel();

    // Load the head model
    loadHeadModel();

    // Setup hand cursor
    setupHandCursor();

    // Load 3D hand model
    if (HAND_USE_3D) {
        loadHandModel();
    }

    // Load scissors (hidden initially)
    loadScissorsModel();

    // Load thin man character
    loadThinManModel();

    // Load rope pull sounds
    loadRopeSounds();

    // Setup GUI for placement tweaking
    if (DEBUG.showGUI) {
        setupGUI();
    }

    // Event listeners
    setupEventListeners();

    // Setup game UI
    setupGameUI();

    // Store camera base position for shake effect
    cameraBasePosition.copy(camera.position);

    // Window resize
    window.addEventListener('resize', onWindowResize);
}

// ===========================================
// PHYSICS SETUP
// ===========================================

function setupPhysics() {
    // Collision configuration
    const collisionConfiguration = new Ammo.btSoftBodyRigidBodyCollisionConfiguration();
    const dispatcher = new Ammo.btCollisionDispatcher(collisionConfiguration);
    const broadphase = new Ammo.btDbvtBroadphase();
    const solver = new Ammo.btSequentialImpulseConstraintSolver();
    const softBodySolver = new Ammo.btDefaultSoftBodySolver();

    physicsWorld = new Ammo.btSoftRigidDynamicsWorld(
        dispatcher,
        broadphase,
        solver,
        collisionConfiguration,
        softBodySolver
    );

    physicsWorld.setGravity(new Ammo.btVector3(0, -9.8, 0));
    physicsWorld.getWorldInfo().set_m_gravity(new Ammo.btVector3(0, -9.8, 0));

    // Create ground plane for rope collision
    createGround();
}

function setupPSXPostProcessing() {
    // Create composer
    composer = new THREE.EffectComposer(renderer);

    // Render pass (renders the scene)
    const renderPass = new THREE.RenderPass(scene, camera);
    composer.addPass(renderPass);

    // PSX shader pass
    const psxPass = new THREE.ShaderPass(PSXShader);
    psxPass.uniforms.resolution.value.set(PSX_RESOLUTION.width, PSX_RESOLUTION.height);
    composer.addPass(psxPass);

    console.log('PSX post-processing enabled at', PSX_RESOLUTION.width + 'x' + PSX_RESOLUTION.height);
}

function createGround() {
    // Visual ground plane - DISABLED for library positioning
    // const groundGeometry = new THREE.PlaneGeometry(20, 20);
    // const groundMaterial = new THREE.MeshStandardMaterial({
    //     color: 0x1a1a1a,
    //     roughness: 0.9,
    //     metalness: 0.0
    // });
    // groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);
    // groundMesh.rotation.x = -Math.PI / 2;  // Lay flat
    // groundMesh.position.y = GROUND_Y;
    // groundMesh.receiveShadow = true;
    // scene.add(groundMesh);

    // Physics ground (static rigid body) - keep for rope collision
    const groundShape = new Ammo.btBoxShape(new Ammo.btVector3(10, 0.5, 10));
    const groundTransform = new Ammo.btTransform();
    groundTransform.setIdentity();
    groundTransform.setOrigin(new Ammo.btVector3(0, GROUND_Y - 0.5, 0));

    const groundMass = 0;  // 0 = static
    const localInertia = new Ammo.btVector3(0, 0, 0);
    const motionState = new Ammo.btDefaultMotionState(groundTransform);
    const rbInfo = new Ammo.btRigidBodyConstructionInfo(groundMass, motionState, groundShape, localInertia);
    const groundBody = new Ammo.btRigidBody(rbInfo);

    physicsWorld.addRigidBody(groundBody);
}

// ===========================================
// ROPE CREATION
// ===========================================

function loadRopeTexture() {
    // Procedural rope shader - generates realistic twisted fiber pattern
    ropeMaterial = new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.clone(RopeShader.uniforms),
        vertexShader: RopeShader.vertexShader,
        fragmentShader: RopeShader.fragmentShader,
        side: THREE.DoubleSide  // Visible from both sides
    });
}

function createRope() {
    const softBodyHelpers = new Ammo.btSoftBodyHelpers();

    // Rope starts at mouth position and extends down (full length)
    const ropeStart = new Ammo.btVector3(MOUTH_POSITION.x, MOUTH_POSITION.y, MOUTH_POSITION.z);
    const ropeEnd = new Ammo.btVector3(MOUTH_POSITION.x, MOUTH_POSITION.y - ROPE_TOTAL_LENGTH, MOUTH_POSITION.z);

    // Create the soft body rope
    ropeSoftBody = softBodyHelpers.CreateRope(
        physicsWorld.getWorldInfo(),
        ropeStart,
        ropeEnd,
        ROPE_SEGMENTS - 1,
        0  // 0 = don't fix any ends initially
    );

    // Configure the rope - tuned for flowy twine feel
    const sbConfig = ropeSoftBody.get_m_cfg();
    sbConfig.set_viterations(4);   // Lower = less stiff, more bendy
    sbConfig.set_piterations(4);   // Lower = looser constraints
    sbConfig.set_kDP(0.01);        // Damping - slightly higher to reduce jitter
    sbConfig.set_kLF(0.0);         // Lift coefficient
    sbConfig.set_kDG(0.01);        // Drag - air resistance

    // Stiffness coefficients - low for rope-like feel
    const sbMaterial = ropeSoftBody.get_m_materials().at(0);
    sbMaterial.set_m_kLST(0.1);    // Linear stiffness (0-1, lower = stretchier)
    sbMaterial.set_m_kAST(0.1);    // Angular stiffness (0-1, lower = bendier)

    // Set mass (lighter = more flowy)
    ropeSoftBody.setTotalMass(0.5, false);  // Balanced mass

    // Calculate how many nodes should be initially visible
    // Node 0 is at mouth, higher indices are further down the rope
    // NEW MODEL:
    // - Last node (149) is fixed at mouth (anchor inside)
    // - Node 0 is the free end you pull
    // - Initially only a few nodes at the END are released
    // - Pulling releases more nodes from the mouth

    const nodes = ropeSoftBody.get_m_nodes();
    const totalNodes = nodes.size();
    const segmentLen = ROPE_TOTAL_LENGTH / ROPE_SEGMENTS;

    // Calculate initial visible nodes (from the end)
    const visibleNodes = Math.ceil(ROPE_VISIBLE_START / segmentLen) + 1;
    releasedNodeCount = visibleNodes;

    // The "first released" node index (counting from end)
    // If releasedNodeCount = 2, then nodes 148, 149 are released
    // firstReleasedIndex = 150 - 2 = 148
    const firstReleasedIndex = totalNodes - releasedNodeCount;

    for (let i = 0; i < totalNodes; i++) {
        const node = nodes.at(i);

        if (i === totalNodes - 1) {
            // Last node (149): fixed at mouth - this is the anchor
            ropeSoftBody.setMass(i, 0);
            tmpVec3.setValue(MOUTH_POSITION.x, MOUTH_POSITION.y, MOUTH_POSITION.z);
            node.set_m_x(tmpVec3);
        } else if (i >= firstReleasedIndex) {
            // Released nodes: have mass, position them hanging from mouth
            const distFromEnd = totalNodes - 1 - i;
            const y = MOUTH_POSITION.y - (distFromEnd * segmentLen);
            tmpVec3.setValue(MOUTH_POSITION.x, y, MOUTH_POSITION.z);
            node.set_m_x(tmpVec3);
            // Mass already set by setTotalMass
        } else {
            // Hidden nodes (0 to firstReleasedIndex-1): no mass, stacked at mouth
            ropeSoftBody.setMass(i, 0);
            tmpVec3.setValue(MOUTH_POSITION.x, MOUTH_POSITION.y, MOUTH_POSITION.z);
            node.set_m_x(tmpVec3);
            node.set_m_v(tmpVec3_2.setValue(0, 0, 0));
        }
    }

    // Add to physics world with collision groups
    // Group 1 = soft bodies, mask -1 = collide with everything
    physicsWorld.addSoftBody(ropeSoftBody, 1, -1);

    // Enable soft body collision with rigid bodies (ground)
    ropeSoftBody.setCollisionFlags(0);

    // Create Three.js mesh for rendering the rope as a tube
    createRopeMesh();
}

function createRopeMesh() {
    // Initialize positions array
    const nodes = ropeSoftBody.get_m_nodes();
    ropePositions = [];

    for (let i = 0; i < nodes.size(); i++) {
        const node = nodes.at(i);
        const pos = node.get_m_x();
        ropePositions.push(new THREE.Vector3(pos.x(), pos.y(), pos.z()));
    }

    // Create a tube geometry that follows the rope path
    updateRopeMesh();
}

function updateRopeMesh() {
    // Remove old mesh (but keep material)
    if (ropeMesh) {
        scene.remove(ropeMesh);
        ropeMesh.geometry.dispose();
        // Don't dispose material - we reuse it
    }

    // Update positions from physics
    const nodes = ropeSoftBody.get_m_nodes();
    const totalNodes = nodes.size();

    // Released nodes are from firstReleasedIndex to end
    // firstReleasedIndex = totalNodes - releasedNodeCount
    const firstReleasedIndex = totalNodes - releasedNodeCount;
    const visiblePositions = [];

    for (let i = firstReleasedIndex; i < totalNodes; i++) {
        const node = nodes.at(i);
        const pos = node.get_m_x();
        visiblePositions.push(new THREE.Vector3(pos.x(), pos.y(), pos.z()));
    }

    // Need at least 2 points to make a curve
    if (visiblePositions.length < 2) {
        return;
    }

    // Calculate actual rope arc length for shader
    ropeCurrentLength = 0;
    for (let i = 1; i < visiblePositions.length; i++) {
        ropeCurrentLength += visiblePositions[i].distanceTo(visiblePositions[i - 1]);
    }

    // Update shader uniform with current rope length
    if (ropeMaterial && ropeMaterial.uniforms && ropeMaterial.uniforms.ropeLength) {
        ropeMaterial.uniforms.ropeLength.value = ropeCurrentLength;
    }

    // Create curve from visible positions only
    const curve = new THREE.CatmullRomCurve3(visiblePositions);

    // Tube segments based on visible length
    const tubeSegments = Math.max(8, visiblePositions.length * 2);

    // Create tube geometry
    const tubeGeometry = new THREE.TubeGeometry(
        curve,
        tubeSegments,
        guiParams.ropeRadius,  // radius from GUI
        8,                  // radial segments
        false               // closed
    );

    // Use procedural shader material
    const material = ropeMaterial || new THREE.MeshStandardMaterial({
        color: 0xc4a574,
        roughness: 0.9,
        metalness: 0.0
    });

    ropeMesh = new THREE.Mesh(tubeGeometry, material);
    scene.add(ropeMesh);

    // Debug: show physics line
    if (DEBUG.showPhysicsRope) {
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(visiblePositions);
        const lineMaterial = new THREE.LineBasicMaterial({ color: 0xff0000 });
        const line = new THREE.Line(lineGeometry, lineMaterial);
        scene.add(line);
    }
}

// ===========================================
// HEAD MODEL
// ===========================================

function loadHeadModel() {
    const loader = new THREE.GLTFLoader();

    loader.load(
        'assets/jonathan-head.glb',
        function(gltf) {
            headModel = gltf.scene;

            // Get original size for reference
            const box = new THREE.Box3().setFromObject(headModel);
            const size = box.getSize(new THREE.Vector3());
            console.log('Head model original size:', size);

            // Apply GUI params (or defaults)
            headModel.position.set(guiParams.headX, guiParams.headY, guiParams.headZ);
            headModel.scale.setScalar(guiParams.headScale);
            headModel.rotation.y = guiParams.headRotY;

            scene.add(headModel);

            // Update rope anchor to match mouth position
            updateRopeAnchor();

            console.log('Head model loaded! Use GUI to adjust placement.');
        },
        function(xhr) {
            console.log('Loading head: ' + (xhr.loaded / xhr.total * 100).toFixed(0) + '%');
        },
        function(error) {
            console.error('Error loading head model:', error);
            // Fall back to placeholder
            createPlaceholderHead();
        }
    );
}

function createPlaceholderHead() {
    // Fallback placeholder sphere
    const geometry = new THREE.SphereGeometry(0.3, 16, 16);
    const material = new THREE.MeshStandardMaterial({
        color: 0x8b6f5c,
        roughness: 0.8
    });
    const mouthMarker = new THREE.Mesh(geometry, material);
    mouthMarker.position.copy(MOUTH_POSITION);
    mouthMarker.position.z -= 0.3;
    scene.add(mouthMarker);
}

function updateRopeAnchor() {
    // Move the fixed end of the rope to the mouth position
    if (ropeSoftBody) {
        const nodes = ropeSoftBody.get_m_nodes();
        const node = nodes.at(0);  // First node (fixed to mouth)
        tmpVec3.setValue(MOUTH_POSITION.x, MOUTH_POSITION.y, MOUTH_POSITION.z);
        node.set_m_x(tmpVec3);
    }
}

// ===========================================
// LIBRARY BACKGROUND
// ===========================================

function loadLibraryModel() {
    const loader = new THREE.GLTFLoader();

    // Set up Draco decoder for compressed meshes
    const dracoLoader = new THREE.DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    loader.setDRACOLoader(dracoLoader);

    loader.load(
        'assets/wizards_library.glb',
        function(gltf) {
            libraryModel = gltf.scene;

            // Apply GUI params
            libraryModel.position.set(guiParams.libraryX, guiParams.libraryY, guiParams.libraryZ);
            libraryModel.scale.setScalar(guiParams.libraryScale);
            libraryModel.rotation.y = guiParams.libraryRotY;

            scene.add(libraryModel);

            console.log('Library background loaded!');
        },
        function(xhr) {
            console.log('Loading library: ' + (xhr.loaded / xhr.total * 100).toFixed(0) + '%');
        },
        function(error) {
            console.error('Error loading library:', error);
        }
    );
}

function updateLibraryFromGUI() {
    if (libraryModel) {
        libraryModel.position.set(guiParams.libraryX, guiParams.libraryY, guiParams.libraryZ);
        libraryModel.scale.setScalar(guiParams.libraryScale);
        libraryModel.rotation.y = guiParams.libraryRotY;
    }
}

// ===========================================
// 3D HAND MODEL
// ===========================================

function loadHandModel() {
    const loader = new THREE.GLTFLoader();

    loader.load(
        'assets/hand.glb',
        function(gltf) {
            handModel = gltf.scene;

            // Scale and rotation from GUI params
            handModel.scale.setScalar(guiParams.handScale);
            handModel.rotation.x = guiParams.handRotX;
            handModel.rotation.y = guiParams.handRotY;
            handModel.rotation.z = guiParams.handRotZ;

            scene.add(handModel);

            // Set up animation mixer
            handMixer = new THREE.AnimationMixer(handModel);

            // Get the animation (should be "Action")
            if (gltf.animations.length > 0) {
                handAction = handMixer.clipAction(gltf.animations[0]);
                handAction.setLoop(THREE.LoopOnce);
                handAction.clampWhenFinished = true;

                // Start at frame 0 (open hand)
                handAction.play();
                handAction.paused = true;
                handAction.time = 0;

                console.log('Hand animation loaded:', gltf.animations[0].name,
                            'duration:', gltf.animations[0].duration + 's');
            }

            // Hide the emoji cursor since we have a 3D hand now
            if (handCursor) {
                handCursor.style.display = 'none';
            }

            console.log('3D hand model loaded!');
        },
        undefined,
        function(error) {
            console.error('Error loading hand model:', error);
            // Keep emoji cursor as fallback
        }
    );
}

function updateHandPosition() {
    if (!handModel) return;

    // Update mouse3D position
    updateMouse3D();

    // Position hand at mouse location in 3D space
    handModel.position.copy(mouse3D);

    // Apply offsets from GUI
    handModel.position.x += guiParams.handOffsetX;
    handModel.position.y += guiParams.handOffsetY;
    handModel.position.z += guiParams.handOffsetZ;

    // Apply rotation from GUI (in case changed via sliders)
    handModel.rotation.x = guiParams.handRotX;
    handModel.rotation.y = guiParams.handRotY;
    handModel.rotation.z = guiParams.handRotZ;

    // Apply scale from GUI
    handModel.scale.setScalar(guiParams.handScale);
}

function playGrabAnimation() {
    if (!handAction) return;

    // Play forward (open -> closed)
    handAction.paused = false;
    handAction.timeScale = 3;  // Speed up the animation
    handAction.setLoop(THREE.LoopOnce);
    handAction.clampWhenFinished = true;

    // If we were playing backward, reset direction
    if (handAction.time >= handAction.getClip().duration) {
        handAction.time = handAction.getClip().duration;
    }
}

function playReleaseAnimation() {
    if (!handAction) return;

    // Play backward (closed -> open)
    handAction.paused = false;
    handAction.timeScale = -3;  // Negative = reverse, speed up
    handAction.setLoop(THREE.LoopOnce);
    handAction.clampWhenFinished = true;

    // If at the start, stay there
    if (handAction.time <= 0) {
        handAction.time = 0;
    }
}

// ===========================================
// SCISSORS
// ===========================================

function loadScissorsModel() {
    const loader = new THREE.GLTFLoader();

    // Set up Draco decoder
    const dracoLoader = new THREE.DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    loader.setDRACOLoader(dracoLoader);

    loader.load(
        'assets/tailors_scissors_opt.glb',
        function(gltf) {
            scissorsModel = gltf.scene;

            // Scale and position (using guiParams for easy tweaking)
            scissorsModel.scale.setScalar(guiParams.scissorsScale);
            scissorsModel.position.set(guiParams.scissorsX, guiParams.scissorsY, guiParams.scissorsZ);
            scissorsModel.rotation.set(guiParams.scissorsRotX, guiParams.scissorsRotY, guiParams.scissorsRotZ);

            // Start hidden (unless GUI says force visible)
            scissorsModel.visible = guiParams.scissorsVisible;
            if (guiParams.scissorsVisible) {
                scissorsVisible = true;
                console.log('Scissors starting visible from GUI setting');
            }

            scene.add(scissorsModel);

            // Set up animation mixer
            scissorsMixer = new THREE.AnimationMixer(scissorsModel);

            if (gltf.animations.length > 0) {
                scissorsAction = scissorsMixer.clipAction(gltf.animations[0]);
                scissorsAction.setLoop(THREE.LoopOnce);
                scissorsAction.clampWhenFinished = true;

                console.log('Scissors animation loaded:', gltf.animations[0].name,
                            'duration:', gltf.animations[0].duration + 's');
            }

            console.log('Scissors model loaded!');

            // Debug: log bounding box to see actual model size
            const box = new THREE.Box3().setFromObject(scissorsModel);
            const size = new THREE.Vector3();
            box.getSize(size);
            console.log('Scissors bounding box size:', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2));
            console.log('Scissors children:', scissorsModel.children.length);

            // Use model's own materials, but set up for fade effect
            const materials = [];
            scissorsModel.traverse((child) => {
                if (child.isMesh) {
                    console.log('Scissors mesh:', child.name, 'type:', child.type);
                    // Make material support transparency for fade-in
                    if (child.material) {
                        child.material.transparent = true;
                        child.material.opacity = 0;  // Start invisible for fade-in
                        materials.push(child.material);
                    }
                }
            });
            // Store first material for fade control (or create array reference)
            scissorsMaterial = materials.length > 0 ? materials : null;
            console.log('Scissors materials set up for fade:', materials.length);
        },
        undefined,
        function(error) {
            console.error('Error loading scissors:', error);
        }
    );
}

function showScissors() {
    if (scissorsModel && !scissorsVisible) {
        scissorsVisible = true;
        scissorsModel.visible = true;
        scissorsModel.position.set(guiParams.scissorsX, guiParams.scissorsY, guiParams.scissorsZ);
        scissorsModel.scale.setScalar(guiParams.scissorsScale);
        scissorsModel.rotation.set(guiParams.scissorsRotX, guiParams.scissorsRotY, guiParams.scissorsRotZ);

        // Start fade-in
        scissorsAppearTime = clock.getElapsedTime();
        if (scissorsMaterial && Array.isArray(scissorsMaterial)) {
            scissorsMaterial.forEach(mat => {
                mat.opacity = 0;
                mat.transparent = true;
            });
        }
        console.log('Scissors appeared! Starting fade-in...');
    }
}

function updateScissors(deltaTime) {
    // Always update mixer if it exists (for animation testing)
    if (scissorsMixer) {
        scissorsMixer.update(deltaTime);
    }

    if (!scissorsModel || !scissorsVisible) return;

    // Handle fade-in (scissorsMaterial is now an array)
    if (scissorsMaterial && Array.isArray(scissorsMaterial) && scissorsMaterial[0]?.opacity < 1) {
        const elapsed = clock.getElapsedTime() - scissorsAppearTime;
        const fadeProgress = Math.min(elapsed / SCISSORS_FADE_DURATION, 1);

        scissorsMaterial.forEach(mat => {
            mat.opacity = fadeProgress;
            // Disable transparency once fully opaque for better rendering
            if (fadeProgress >= 1) {
                mat.transparent = false;
            }
        });
    }

    // If grabbed, follow hand/mouse
    if (scissorsGrabbed && !scissorsCutting) {
        scissorsModel.position.copy(mouse3D);
        scissorsModel.position.z += 0.2;

        // Check if close enough to mouth to cut
        const distToMouth = scissorsModel.position.distanceTo(MOUTH_POSITION);
        if (distToMouth < CUT_DISTANCE) {
            triggerCut();
        }
    } else if (!scissorsCutting) {
        // Slow rotation when not grabbed (mystical floating effect)
        scissorsModel.rotation.x += deltaTime * 0.3;
        scissorsModel.rotation.y += deltaTime * 0.5;
        scissorsModel.rotation.z += deltaTime * 0.2;
    }
}

function tryGrabScissors() {
    if (!scissorsModel || !scissorsVisible || scissorsCutting) return false;

    updateMouse3D();
    const distToScissors = mouse3D.distanceTo(scissorsModel.position);

    if (distToScissors < 0.5) {
        scissorsGrabbed = true;
        console.log('Grabbed scissors!');

        // Hide scissors prompt
        if (scissorsPrompt) {
            scissorsPrompt.classList.remove('show');
        }
        return true;
    }
    return false;
}

function releaseScissors() {
    scissorsGrabbed = false;
}

function triggerCut() {
    if (scissorsCutting) return;
    scissorsCutting = true;

    console.log('Cutting the rope!');

    // Play scissors animation
    if (scissorsAction) {
        scissorsAction.reset();
        scissorsAction.play();
    }

    // Position scissors at mouth for the cut
    scissorsModel.position.copy(MOUTH_POSITION);
    scissorsModel.position.z += 0.1;

    // After animation, detach rope and win
    setTimeout(() => {
        detachRope();
        winGame();
    }, 1000);  // Wait for cut animation
}

function detachRope() {
    if (!ropeSoftBody) return;

    // Release the anchor node (give it mass so it falls)
    const nodes = ropeSoftBody.get_m_nodes();
    const totalNodes = nodes.size();
    const anchorNode = totalNodes - 1;

    // Give anchor node mass so it falls
    const massPerNode = 0.5 / ROPE_SEGMENTS;
    ropeSoftBody.setMass(anchorNode, massPerNode);

    console.log('Rope detached!');
}

// ===========================================
// THIN MAN CHARACTER
// ===========================================

function loadThinManModel() {
    const loader = new THREE.GLTFLoader();

    // Set up Draco decoder
    const dracoLoader = new THREE.DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    loader.setDRACOLoader(dracoLoader);

    loader.load(
        'assets/thin-man.glb',
        function(gltf) {
            thinManModel = gltf.scene;

            // Apply initial position and scale from GUI params
            thinManModel.position.set(guiParams.thinManX, guiParams.thinManY, guiParams.thinManZ);
            thinManModel.scale.setScalar(guiParams.thinManScale);

            scene.add(thinManModel);

            // Set up animation mixer
            thinManMixer = new THREE.AnimationMixer(thinManModel);

            if (gltf.animations.length > 0) {
                // Play the first animation (walking)
                thinManAction = thinManMixer.clipAction(gltf.animations[0]);
                thinManAction.setLoop(THREE.LoopRepeat);
                thinManAction.play();

                console.log('Thin Man animation loaded:', gltf.animations[0].name,
                            'duration:', gltf.animations[0].duration + 's');
                console.log('Available animations:', gltf.animations.map(a => a.name));
            }

            // Debug: log bounding box
            const box = new THREE.Box3().setFromObject(thinManModel);
            const size = new THREE.Vector3();
            box.getSize(size);
            console.log('Thin Man loaded! Bounding box size:', size.x.toFixed(2), size.y.toFixed(2), size.z.toFixed(2));
        },
        function(xhr) {
            console.log('Loading Thin Man: ' + (xhr.loaded / xhr.total * 100).toFixed(0) + '%');
        },
        function(error) {
            console.error('Error loading Thin Man:', error);
        }
    );
}

function updateThinMan(deltaTime) {
    if (!thinManModel) return;

    // Update animation mixer with speed control
    if (thinManMixer) {
        thinManMixer.update(deltaTime * guiParams.thinManAnimSpeed);
    }

    // Apply position and scale from GUI in real-time
    thinManModel.position.y = guiParams.thinManY;
    thinManModel.position.z = guiParams.thinManZ;
    thinManModel.scale.setScalar(guiParams.thinManScale);

    // Walking back and forth within bounds
    const walkSpeed = guiParams.thinManWalkSpeed * deltaTime;
    thinManModel.position.x += walkSpeed * thinManWalkDirection;

    // Check bounds and reverse direction
    if (thinManModel.position.x >= guiParams.thinManBoundsMax) {
        thinManModel.position.x = guiParams.thinManBoundsMax;
        thinManWalkDirection = -1;
        thinManModel.rotation.y = guiParams.thinManRotY + Math.PI;  // Face left + base rotation
    } else if (thinManModel.position.x <= guiParams.thinManBoundsMin) {
        thinManModel.position.x = guiParams.thinManBoundsMin;
        thinManWalkDirection = 1;
        thinManModel.rotation.y = guiParams.thinManRotY;  // Face right + base rotation
    }
}

function updateThinManFromGUI() {
    if (thinManModel) {
        thinManModel.position.set(guiParams.thinManX, guiParams.thinManY, guiParams.thinManZ);
        thinManModel.scale.setScalar(guiParams.thinManScale);
        // Apply rotation based on current walk direction
        thinManModel.rotation.y = guiParams.thinManRotY + (thinManWalkDirection === -1 ? Math.PI : 0);
    }
}

// Feed more rope out of the mouth as the user pulls
function updateRopeFeeding() {
    if (!ropeSoftBody) return;

    const nodes = ropeSoftBody.get_m_nodes();
    const totalNodes = nodes.size();

    // First released node (the "tip" being pulled)
    const firstReleasedIndex = totalNodes - releasedNodeCount;
    if (firstReleasedIndex < 0 || firstReleasedIndex >= totalNodes) return;

    // Check the tip node - if it's been pulled down enough, release more from mouth
    const tipNode = nodes.at(firstReleasedIndex);
    const pos = tipNode.get_m_x();
    const currentY = pos.y();

    // If the tip has moved down enough, release more nodes from mouth
    if (MOUTH_POSITION.y - currentY > FEED_THRESHOLD && firstReleasedIndex > 0) {
        const nodesToRelease = Math.min(NODES_PER_FEED, firstReleasedIndex);

        for (let i = 0; i < nodesToRelease; i++) {
            const nodeIndex = firstReleasedIndex - 1 - i;
            if (nodeIndex >= 0) {
                // Give this node mass so it can move
                const massPerNode = 0.5 / ROPE_SEGMENTS;
                ropeSoftBody.setMass(nodeIndex, massPerNode);
            }
        }
        releasedNodeCount += nodesToRelease;
    }

    // Keep unreleased nodes (0 to new firstReleasedIndex-1) at mouth
    const newFirstReleasedIndex = totalNodes - releasedNodeCount;
    for (let i = 0; i < newFirstReleasedIndex; i++) {
        const node = nodes.at(i);
        tmpVec3.setValue(MOUTH_POSITION.x, MOUTH_POSITION.y, MOUTH_POSITION.z);
        node.set_m_x(tmpVec3);
        node.set_m_v(tmpVec3_2.setValue(0, 0, 0));
    }
}

// ===========================================
// HAND CURSOR
// ===========================================

function setupHandCursor() {
    handCursor = document.getElementById('hand-cursor');
    handCursor.textContent = HAND_OPEN;
}

function updateHandCursor(x, y) {
    handCursor.style.left = x + 'px';
    handCursor.style.top = y + 'px';
}

function setGrabbing(grabbing) {
    isGrabbing = grabbing;
    handCursor.textContent = grabbing ? HAND_CLOSED : HAND_OPEN;

    if (grabbing) {
        handCursor.classList.add('grabbing');
        // Play 3D hand grab animation
        if (HAND_USE_3D) {
            playGrabAnimation();
        }
    } else {
        handCursor.classList.remove('grabbing');
        stopRopeSound();
        // Play 3D hand release animation
        if (HAND_USE_3D) {
            playReleaseAnimation();
        }
    }
}

// ===========================================
// ROPE SOUNDS
// ===========================================

function loadRopeSounds() {
    // Short pull sounds (01-03)
    const shortSoundFiles = [
        'assets/rope_pull_01.mp3',
        'assets/rope_pull_02.mp3',
        'assets/rope_pull_03.mp3'
    ];

    shortSoundFiles.forEach(file => {
        const audio = new Audio(file);
        audio.preload = 'auto';
        ropeSounds.push(audio);
    });

    // Long pull sound (04)
    longRopeSound = new Audio('assets/rope_pull_04.mp3');
    longRopeSound.preload = 'auto';

    console.log('Loaded', ropeSounds.length, 'short rope sounds + 1 long rope sound');
}

function playRandomRopeSound() {
    const now = performance.now() / 1000;
    const pullDuration = now - pullStartTime;

    // Check if we should switch to long pull sound
    if (pullDuration > LONG_PULL_THRESHOLD) {
        // Switch to long sound if not already playing
        if (currentRopeSound !== longRopeSound || longRopeSound.ended || longRopeSound.paused) {
            // Stop any current short sound
            if (currentRopeSound && currentRopeSound !== longRopeSound) {
                currentRopeSound.pause();
                currentRopeSound.currentTime = 0;
            }
            currentRopeSound = longRopeSound;
            longRopeSound.currentTime = 0;
            longRopeSound.play().catch(e => {});
        }
        return;
    }

    // Short pull: Don't start a new sound if one is still playing
    if (currentRopeSound && !currentRopeSound.ended && !currentRopeSound.paused) {
        return;
    }

    // Pick a random short sound, avoiding the last one played
    let index;
    do {
        index = Math.floor(Math.random() * ropeSounds.length);
    } while (index === lastRopeSoundIndex && ropeSounds.length > 1);

    lastRopeSoundIndex = index;
    currentRopeSound = ropeSounds[index];
    currentRopeSound.currentTime = 0;
    currentRopeSound.play().catch(e => {
        // Ignore autoplay errors (user hasn't interacted yet)
    });
}

function stopRopeSound() {
    if (currentRopeSound && !currentRopeSound.paused) {
        currentRopeSound.pause();
        currentRopeSound.currentTime = 0;
    }
    currentRopeSound = null;
    isPulling = false;
}

// ===========================================
// GRAB MECHANICS
// ===========================================

function tryGrab() {
    // If scissors are visible, try to grab them first
    if (scissorsVisible && !scissorsCutting) {
        if (tryGrabScissors()) {
            setGrabbing(true);
            return;
        }
    }

    // Find the closest rope node to the mouse position
    updateMouse3D();

    const nodes = ropeSoftBody.get_m_nodes();
    const totalNodes = nodes.size();

    // Released nodes are from firstReleasedIndex to totalNodes-2
    // (totalNodes-1 is the anchor at mouth, can't grab that)
    const firstReleasedIndex = totalNodes - releasedNodeCount;

    let closestDist = Infinity;
    let closestNode = -1;

    // Only check released (visible) nodes, skip last node (fixed at mouth)
    for (let i = firstReleasedIndex; i < totalNodes - 1; i++) {
        const node = nodes.at(i);
        const pos = node.get_m_x();
        const nodePos = new THREE.Vector3(pos.x(), pos.y(), pos.z());

        const dist = nodePos.distanceTo(mouse3D);
        if (dist < closestDist && dist < GRAB_DISTANCE) {
            closestDist = dist;
            closestNode = i;
        }
    }

    if (closestNode >= 0) {
        grabNode = closestNode;
        setGrabbing(true);

        // Start game timer on first grab
        startGame();

        if (DEBUG.logGrabState) {
            console.log('Grabbed node:', grabNode);
        }
    }
}

function releaseGrab() {
    if (grabNode !== null) {
        if (DEBUG.logGrabState) {
            console.log('Released node:', grabNode);
        }
        grabNode = null;
    }
    // Also release scissors if grabbed
    if (scissorsGrabbed) {
        releaseScissors();
    }
    setGrabbing(false);
}

function updateGrab() {
    if (grabNode === null || !isGrabbing) return;

    updateMouse3D();

    // Apply force toward mouse position instead of teleporting
    // This keeps the rope continuous
    const nodes = ropeSoftBody.get_m_nodes();
    const node = nodes.at(grabNode);
    const pos = node.get_m_x();

    // Calculate direction and distance to mouse
    const dx = mouse3D.x - pos.x();
    const dy = mouse3D.y - pos.y();
    const dz = mouse3D.z - pos.z();

    // Check if we're actively pulling (cursor moved enough from node)
    const pullDistance = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (pullDistance > 0.05) {
        // Start tracking pull duration
        if (!isPulling) {
            isPulling = true;
            pullStartTime = performance.now() / 1000;
        }
        // Play rope sound when actively pulling
        playRandomRopeSound();

        // Screen effects based on pull intensity
        const pullIntensity = Math.min(1, pullDistance / 0.5);
        triggerScreenShake(pullIntensity * 0.02);
        if (pullDistance > 0.3) {
            triggerFOVPulse(pullIntensity * 3);
        }
    } else {
        // Not actively pulling - reset
        if (isPulling) {
            stopRopeSound();
        }
    }

    // Apply as velocity (strong pull toward cursor)
    const strength = 30;  // How strongly it follows the cursor
    tmpVec3.setValue(dx * strength, dy * strength, dz * strength);
    node.set_m_v(tmpVec3);
}

function updateMouse3D() {
    // Convert 2D mouse position to 3D position on a plane
    const vector = new THREE.Vector3(
        (mousePos.x / window.innerWidth) * 2 - 1,
        -(mousePos.y / window.innerHeight) * 2 + 1,
        0.5
    );

    vector.unproject(camera);
    const dir = vector.sub(camera.position).normalize();

    // Project onto a plane at z = 0
    const distance = -camera.position.z / dir.z;
    mouse3D = camera.position.clone().add(dir.multiplyScalar(distance));
}

// ===========================================
// EVENT LISTENERS
// ===========================================

function setupEventListeners() {
    const canvas = renderer.domElement;

    // Mouse events
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('mouseup', onMouseUp);

    // Touch events
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);

    // Track mouse even outside canvas for cursor
    document.addEventListener('mousemove', onDocumentMouseMove);
}

function onDocumentMouseMove(event) {
    updateHandCursor(event.clientX, event.clientY);
    // Also update mousePos for 3D hand tracking
    mousePos.x = event.clientX;
    mousePos.y = event.clientY;
}

function onMouseMove(event) {
    mousePos.x = event.clientX;
    mousePos.y = event.clientY;
}

function onMouseDown(event) {
    event.preventDefault();
    mousePos.x = event.clientX;
    mousePos.y = event.clientY;
    tryGrab();
}

function onMouseUp(event) {
    releaseGrab();
}

function onTouchStart(event) {
    event.preventDefault();
    if (event.touches.length > 0) {
        const touch = event.touches[0];
        mousePos.x = touch.clientX;
        mousePos.y = touch.clientY;
        updateHandCursor(touch.clientX, touch.clientY);
        tryGrab();
    }
}

function onTouchMove(event) {
    event.preventDefault();
    if (event.touches.length > 0) {
        const touch = event.touches[0];
        mousePos.x = touch.clientX;
        mousePos.y = touch.clientY;
        updateHandCursor(touch.clientX, touch.clientY);
    }
}

function onTouchEnd(event) {
    releaseGrab();
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);

    if (PSX_ENABLED && composer) {
        composer.setSize(window.innerWidth, window.innerHeight);
    }
}

// ===========================================
// GAME UI & PROGRESS
// ===========================================

function setupGameUI() {
    timerElement = document.getElementById('timer');
    progressBar = document.getElementById('progress-bar');
    progressText = document.getElementById('progress-text');
    winScreen = document.getElementById('win-screen');
    finalTimeElement = document.getElementById('final-time');
    titleScreen = document.getElementById('title-screen');
    scissorsPrompt = document.getElementById('scissors-prompt');

    // Load start sound (music) - loops forever
    startSound = new Audio('assets/start_sound.mp3');
    startSound.preload = 'auto';
    startSound.loop = true;  // Loop forever

    // Start music on first user interaction (click anywhere)
    document.addEventListener('click', startMusic, { once: true });
    document.addEventListener('touchstart', startMusic, { once: true });

    // Restart button
    document.getElementById('restart-btn').addEventListener('click', restartGame);
}

function startMusic() {
    if (musicStarted || !startSound) return;
    musicStarted = true;
    startSound.play().catch(e => console.log('Music play failed:', e));
    console.log('Music started!');
}

function startGame() {
    if (gameStarted || gameCompleted) return;
    gameStarted = true;
    gameStartTime = performance.now();
    console.log('Game started!');

    // Hide title screen
    if (titleScreen) {
        titleScreen.classList.add('hidden');
    }
}

function updateGameProgress() {
    if (gameCompleted) return;

    // Calculate progress based on released nodes
    const totalNodes = ROPE_SEGMENTS;
    const maxReleasable = totalNodes - 2;  // Can't release anchor node
    ropeProgress = Math.min(1, (releasedNodeCount - 2) / maxReleasable);

    // Update UI
    if (progressBar) {
        progressBar.style.width = (ropeProgress * 100) + '%';
    }
    if (progressText) {
        progressText.textContent = Math.floor(ropeProgress * 100) + '% pulled';
    }

    // Update timer
    if (gameStarted && timerElement) {
        gameElapsedTime = (performance.now() - gameStartTime) / 1000;
        timerElement.textContent = formatTime(gameElapsedTime);
    }

    // Show scissors when rope is almost out
    if (ropeProgress >= 0.90 && !scissorsVisible && !gameCompleted) {
        showScissors();
    }

    // Show scissors prompt at 100%
    if (ropeProgress >= 1.0 && scissorsVisible && !scissorsGrabbed && !gameCompleted && scissorsPrompt) {
        scissorsPrompt.classList.add('show');
    }
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins + ':' + secs.toFixed(2).padStart(5, '0');
}

function winGame() {
    gameCompleted = true;
    console.log('You pulled it all out in ' + formatTime(gameElapsedTime));

    // Pause to enjoy the moment of no rope in the mouth
    const WIN_DELAY = 2000;  // 2 seconds to breathe

    setTimeout(() => {
        // Show win screen with fade-in
        if (winScreen) {
            winScreen.classList.add('show');
            // Small delay before fade-in for CSS transition to work
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    winScreen.classList.add('visible');
                });
            });
        }
        if (finalTimeElement) {
            finalTimeElement.textContent = formatTime(gameElapsedTime);
        }
    }, WIN_DELAY);
}

function restartGame() {
    // Hide win screen
    if (winScreen) {
        winScreen.classList.remove('visible');
        winScreen.classList.remove('show');
    }

    // Keep title screen hidden on replay - jump right back in
    // Music keeps playing too

    // Hide scissors prompt
    if (scissorsPrompt) {
        scissorsPrompt.classList.remove('show');
    }

    // Reset game state
    gameStarted = false;
    gameCompleted = false;
    gameStartTime = 0;
    gameElapsedTime = 0;
    ropeProgress = 0;

    // Reset scissors state
    scissorsVisible = false;
    scissorsGrabbed = false;
    scissorsCutting = false;
    scissorsAppearTime = 0;
    if (scissorsModel) {
        scissorsModel.visible = false;
        scissorsModel.position.set(guiParams.scissorsX, guiParams.scissorsY, guiParams.scissorsZ);
        scissorsModel.rotation.set(guiParams.scissorsRotX, guiParams.scissorsRotY, guiParams.scissorsRotZ);
    }
    if (scissorsMaterial && Array.isArray(scissorsMaterial)) {
        scissorsMaterial.forEach(mat => {
            mat.opacity = 0;
            mat.transparent = true;
        });
    }
    if (scissorsAction) {
        scissorsAction.stop();
        scissorsAction.reset();
    }

    // Reset UI
    if (timerElement) timerElement.textContent = '0:00.00';
    if (progressBar) progressBar.style.width = '0%';
    if (progressText) progressText.textContent = '0% pulled';

    // Reset rope - need to recreate it
    if (ropeSoftBody) {
        physicsWorld.removeSoftBody(ropeSoftBody);
    }
    if (ropeMesh) {
        scene.remove(ropeMesh);
        ropeMesh.geometry.dispose();
    }
    releasedNodeCount = 0;
    createRope();

    console.log('Game restarted!');
}

// ===========================================
// SCREEN EFFECTS
// ===========================================

function updateScreenEffects(deltaTime) {
    // Screen shake decay
    if (screenShakeIntensity > 0) {
        screenShakeIntensity *= 0.9;  // Decay
        if (screenShakeIntensity < 0.001) screenShakeIntensity = 0;

        // Apply shake to camera
        camera.position.x = cameraBasePosition.x + (Math.random() - 0.5) * screenShakeIntensity;
        camera.position.y = cameraBasePosition.y + (Math.random() - 0.5) * screenShakeIntensity;
    } else {
        camera.position.x = cameraBasePosition.x;
        camera.position.y = cameraBasePosition.y;
    }

    // FOV interpolation
    camera.fov += (targetFOV - camera.fov) * 0.1;
    camera.updateProjectionMatrix();
}

function triggerScreenShake(intensity) {
    screenShakeIntensity = Math.max(screenShakeIntensity, intensity);
}

function triggerFOVPulse(amount) {
    targetFOV = baseFOV + amount;
    // Reset after a moment
    setTimeout(() => {
        targetFOV = baseFOV;
    }, 100);
}

// ===========================================
// GUI FOR PLACEMENT
// ===========================================

function setupGUI() {
    gui = new lil.GUI();

    // Rope anchor folder
    const ropeFolder = gui.addFolder('Rope Position');
    ropeFolder.add(guiParams, 'ropeX', -3, 3, 0.01).name('Anchor X').onChange(updateRopeFromGUI);
    ropeFolder.add(guiParams, 'ropeY', -3, 3, 0.01).name('Anchor Y').onChange(updateRopeFromGUI);
    ropeFolder.add(guiParams, 'ropeZ', -3, 3, 0.01).name('Anchor Z').onChange(updateRopeFromGUI);
    ropeFolder.add(guiParams, 'ropeRadius', 0.005, 0.2, 0.001).name('Thickness').onChange(updateRopeFromGUI);

    // Rope shader folder
    const shaderFolder = gui.addFolder('Rope Appearance');
    shaderFolder.add(guiParams, 'strandCount', 2, 8, 1).name('Strand Count').onChange(updateShaderFromGUI);
    shaderFolder.add(guiParams, 'twistRate', 2, 30, 0.5).name('Twist Rate').onChange(updateShaderFromGUI);
    shaderFolder.add(guiParams, 'fiberDensity', 10, 80, 1).name('Fiber Density').onChange(updateShaderFromGUI);
    shaderFolder.add(guiParams, 'fiberStrength', 0, 1, 0.05).name('Fiber Strength').onChange(updateShaderFromGUI);
    shaderFolder.addColor(guiParams, 'baseColorHex').name('Base Color').onChange(updateShaderFromGUI);
    shaderFolder.addColor(guiParams, 'darkColorHex').name('Dark Color').onChange(updateShaderFromGUI);
    shaderFolder.open();

    // Head model folder
    const headFolder = gui.addFolder('Head Model');
    headFolder.add(guiParams, 'headX', -5, 5, 0.01).onChange(updateHeadFromGUI);
    headFolder.add(guiParams, 'headY', -5, 5, 0.01).onChange(updateHeadFromGUI);
    headFolder.add(guiParams, 'headZ', -5, 5, 0.01).onChange(updateHeadFromGUI);
    headFolder.add(guiParams, 'headScale', 0.1, 50, 0.1).onChange(updateHeadFromGUI);
    headFolder.add(guiParams, 'headRotY', -Math.PI, Math.PI, 0.01).onChange(updateHeadFromGUI);

    // Camera folder
    const camFolder = gui.addFolder('Camera');
    camFolder.add(guiParams, 'camX', -10, 10, 0.1).onChange(updateCameraFromGUI);
    camFolder.add(guiParams, 'camY', -10, 10, 0.1).onChange(updateCameraFromGUI);
    camFolder.add(guiParams, 'camZ', 0.5, 20, 0.1).onChange(updateCameraFromGUI);

    // 3D Hand folder
    const handFolder = gui.addFolder('3D Hand');
    handFolder.add(guiParams, 'handScale', 0.01, 1, 0.01).name('Scale');
    handFolder.add(guiParams, 'handRotX', -Math.PI, Math.PI, 0.05).name('Rotation X');
    handFolder.add(guiParams, 'handRotY', -Math.PI, Math.PI, 0.05).name('Rotation Y');
    handFolder.add(guiParams, 'handRotZ', -Math.PI, Math.PI, 0.05).name('Rotation Z');
    handFolder.add(guiParams, 'handOffsetX', -1, 1, 0.01).name('Offset X');
    handFolder.add(guiParams, 'handOffsetY', -1, 1, 0.01).name('Offset Y');
    handFolder.add(guiParams, 'handOffsetZ', -1, 1, 0.01).name('Offset Z');

    // Library folder
    const libraryFolder = gui.addFolder('Library Background');
    libraryFolder.add(guiParams, 'libraryX', -20, 20, 0.1).name('Position X').onChange(updateLibraryFromGUI);
    libraryFolder.add(guiParams, 'libraryY', -20, 20, 0.1).name('Position Y').onChange(updateLibraryFromGUI);
    libraryFolder.add(guiParams, 'libraryZ', -30, 10, 0.1).name('Position Z').onChange(updateLibraryFromGUI);
    libraryFolder.add(guiParams, 'libraryScale', 0.01, 2, 0.01).name('Scale').onChange(updateLibraryFromGUI);
    libraryFolder.add(guiParams, 'libraryRotY', -Math.PI, Math.PI, 0.05).name('Rotation Y').onChange(updateLibraryFromGUI);
    libraryFolder.open();

    // Scissors folder
    const scissorsFolder = gui.addFolder('Scissors');
    scissorsFolder.add(guiParams, 'scissorsVisible').name('Force Visible').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsX', -5, 5, 0.1).name('Position X').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsY', -2, 4, 0.1).name('Position Y').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsZ', -2, 3, 0.1).name('Position Z').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsScale', 0.01, 5, 0.01).name('Scale').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsRotX', -Math.PI, Math.PI, 0.05).name('Rotation X').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsRotY', -Math.PI, Math.PI, 0.05).name('Rotation Y').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'scissorsRotZ', -Math.PI, Math.PI, 0.05).name('Rotation Z').onChange(updateScissorsFromGUI);
    scissorsFolder.add(guiParams, 'testScissorsAnim').name('Test Animation');
    scissorsFolder.open();

    // Thin Man folder
    const thinManFolder = gui.addFolder('Thin Man');
    thinManFolder.add(guiParams, 'thinManX', -10, 10, 0.1).name('Start X').onChange(updateThinManFromGUI);
    thinManFolder.add(guiParams, 'thinManY', -5, 5, 0.1).name('Position Y').onChange(updateThinManFromGUI);
    thinManFolder.add(guiParams, 'thinManZ', -10, 10, 0.1).name('Position Z').onChange(updateThinManFromGUI);
    thinManFolder.add(guiParams, 'thinManScale', 0.1, 5, 0.1).name('Scale').onChange(updateThinManFromGUI);
    thinManFolder.add(guiParams, 'thinManRotY', -Math.PI, Math.PI, 0.05).name('Rotation Y').onChange(updateThinManFromGUI);
    thinManFolder.add(guiParams, 'thinManAnimSpeed', 0, 3, 0.1).name('Animation Speed');
    thinManFolder.add(guiParams, 'thinManWalkSpeed', 0, 3, 0.1).name('Walk Speed');
    thinManFolder.add(guiParams, 'thinManBoundsMin', -10, 0, 0.1).name('Bounds Min X');
    thinManFolder.add(guiParams, 'thinManBoundsMax', 0, 10, 0.1).name('Bounds Max X');
    thinManFolder.open();

    // Log button
    gui.add(guiParams, 'logValues').name('Log Values to Console');
}

function updateScissorsFromGUI() {
    if (scissorsModel) {
        scissorsModel.position.set(guiParams.scissorsX, guiParams.scissorsY, guiParams.scissorsZ);
        scissorsModel.scale.setScalar(guiParams.scissorsScale);
        scissorsModel.rotation.set(guiParams.scissorsRotX, guiParams.scissorsRotY, guiParams.scissorsRotZ);
        // Allow forcing visible for testing
        if (guiParams.scissorsVisible) {
            scissorsModel.visible = true;
            scissorsVisible = true;
            console.log('Scissors forced visible at:', guiParams.scissorsX, guiParams.scissorsY, guiParams.scissorsZ, 'scale:', guiParams.scissorsScale);
        }
    } else {
        console.log('Scissors model not loaded yet!');
    }
}

function updateShaderFromGUI() {
    if (ropeMaterial && ropeMaterial.uniforms) {
        ropeMaterial.uniforms.strandCount.value = guiParams.strandCount;
        ropeMaterial.uniforms.twistRate.value = guiParams.twistRate;
        ropeMaterial.uniforms.fiberDensity.value = guiParams.fiberDensity;
        ropeMaterial.uniforms.fiberStrength.value = guiParams.fiberStrength;
        ropeMaterial.uniforms.baseColor.value.setStyle(guiParams.baseColorHex);
        ropeMaterial.uniforms.darkColor.value.setStyle(guiParams.darkColorHex);
    }
}

function updateRopeFromGUI() {
    MOUTH_POSITION.set(guiParams.ropeX, guiParams.ropeY, guiParams.ropeZ);

    // Update the fixed rope node
    if (ropeSoftBody) {
        const nodes = ropeSoftBody.get_m_nodes();
        const node = nodes.at(0);
        tmpVec3.setValue(MOUTH_POSITION.x, MOUTH_POSITION.y, MOUTH_POSITION.z);
        node.set_m_x(tmpVec3);
    }
}

function updateHeadFromGUI() {
    if (headModel) {
        headModel.position.set(guiParams.headX, guiParams.headY, guiParams.headZ);
        headModel.scale.setScalar(guiParams.headScale);
        headModel.rotation.y = guiParams.headRotY;
    }
}

function updateCameraFromGUI() {
    camera.position.set(guiParams.camX, guiParams.camY, guiParams.camZ);
    camera.lookAt(0, guiParams.ropeY, 0);
}

// ===========================================
// ANIMATION LOOP
// ===========================================

function animate() {
    requestAnimationFrame(animate);

    const deltaTime = clock.getDelta();

    // Update 3D hand position and animation
    if (HAND_USE_3D) {
        updateHandPosition();
        if (handMixer) {
            handMixer.update(deltaTime);
        }
    }

    // Update physics
    if (physicsWorld) {
        // Apply grab constraint
        updateGrab();

        // Feed more rope out as user pulls
        updateRopeFeeding();

        // Step physics
        physicsWorld.stepSimulation(deltaTime, 10);

        // Update rope mesh
        updateRopeMesh();
    }

    // Update scissors
    updateScissors(deltaTime);

    // Update thin man
    updateThinMan(deltaTime);

    // Update game progress and UI
    updateGameProgress();

    // Update screen effects (shake, FOV)
    updateScreenEffects(deltaTime);

    // Render with PSX effect or normal
    if (PSX_ENABLED && composer) {
        composer.render();
    } else {
        renderer.render(scene, camera);
    }
}

// ===========================================
// mann.cool Virtual Controller Support
// ===========================================

window.addEventListener('message', (event) => {
    const { type, key, eventType } = event.data || {};

    if (type === 'clickEvent') {
        if (eventType === 'mousedown') {
            tryGrab();
        } else if (eventType === 'mouseup') {
            releaseGrab();
        }
    }
});

// Track play on load
fetch('https://mann.cool/api/plays', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug: 'mouth-dream', source: 'direct' }),
}).catch(() => {});
