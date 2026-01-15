# Mouth Dream - Progress

## Concept
A game based on a recurring dream about pulling twine/string out of your mouth. The dream involves endlessly pulling twine from behind the teeth, then finding scissors to cut it. Now a speed-run game - how fast can you pull it all out and cut it?

## Tech Stack
- **Three.js** - 3D rendering
- **Ammo.js** - Bullet physics engine (soft body rope simulation)
- **lil-gui** - Debug GUI for tweaking values
- **Draco** - Mesh compression for GLB models

## What's Working

### Core Setup
- Three.js scene with camera, lighting, renderer
- Ammo.js physics world with soft body support
- Responsive canvas (fits any device)
- mann.cool virtual controller support built in
- Play tracking endpoint integrated

### Rope Physics
- Real soft body rope using `btSoftBodyHelpers.CreateRope()`
- 150 segments for smooth curves (30 units total length)
- Tuned physics params for flowy twine feel
- **Anchor model**: Last node (149) fixed at mouth, node 0 is the free end you pull
- Rendered as TubeGeometry following physics nodes

### Procedural Rope Shader
- Custom GLSL shader generates realistic twisted fiber pattern
- 8 spiral strands wrapping around the rope
- Fine fiber noise for hemp/twine texture
- Horizontal stripe markers fixed in world space

### Rope Feeding System
- 30 units of total rope (150 segments)
- Only ~2 nodes visible initially
- When you pull past threshold, more nodes release
- Released nodes gain mass and join physics simulation

### PSX Post-Processing Shader
- Renders at 640x480 (configurable)
- Color depth reduction (32 levels - 15-bit color feel)
- 4x4 Bayer matrix ordered dithering
- Pixelated upscaling via CSS

### 3D Hand Cursor
- Rigged hand model replaces emoji cursor
- Follows mouse in 3D space
- Animated grab/release (open hand -> fist)
- Tuned values:
  - Scale: 0.38
  - Rotation: (-0.1, -3.142, -1.2)
  - Offset: (0, 0, 0.3)

### Rope Pull Sounds
- 4 sound effects (converted from WAV to MP3)
- `rope_pull_01-03.mp3` for short pulls
- `rope_pull_04.mp3` for long continuous pulls (>1.5s)
- Random playback avoiding repeats

### Wizard's Library Background
- Optimized from 14MB -> 897KB using gltf-transform:
  - Draco mesh compression
  - WebP textures at 512px
- Positioned behind the head scene
- Values: pos(-1.1, -3.1, -12.1), scale(1.44), rotY(-0.65)

### Surreal Gothic UI
- **Fonts**:
  - Jacquard - Main titles ("Mouth Dream", "PULLED")
  - New Rocker - Numbers (timer, final time)
  - Castoro Titling - Subtitles and buttons
- Dark brown/sepia color palette (#c9b896, #8b4513, #4a3728)
- Glowing text shadows
- Sharp-edged progress bar (no rounded corners)
- Transparent button with hover glow

### Title Screen
- "Mouth Dream" title at top
- Pulsing instruction: "click or tap to pull the string out of my mouth"
- Fades out on first grab

### Start Sound
- `start_sound.mp3` (2:18) plays on first click
- Continues playing through restarts

### Scissors (WORKING!)
- **Model**: `tailors_scissors_opt.glb` (2.2MB, Draco compressed)
- Has cutting animation (3.64 seconds)
- Appears at 90% rope pulled
- **Fade-in**: 1.5 second fade when appearing
- **Floating rotation**: Slow mystical rotation on all axes when not grabbed
- Grabbable, follows cursor when grabbed
- Triggers cut when near mouth
- Detaches rope anchor on cut
- Position: (-2.40, 1.60, 0.00), Scale: 0.22

### Scissors Prompt
- "use the scissors" appears at 100% rope pulled
- Pulsing glow animation
- Disappears when scissors grabbed

### Game UI & Mechanics
- **Timer**: Starts on first grab, shows mm:ss.cc (New Rocker font)
- **Progress bar**: Shows % of rope pulled out
- **Win screen**: 2 second delay after cut to enjoy the moment, then fade-in
- **Screen shake**: Subtle shake while pulling
- **FOV pulse**: Camera zoom on hard pulls

### Head Model
- Meshy-generated 3D model of Jonathan
- Optimized to 25MB
- Position: (0, 0.70, 0), Scale: 5.80
- Mouth anchor: (-0.17, 1.60, 0.05)

### Debug GUI
- Toggle with `DEBUG.showGUI = true`
- Controls for rope, head, camera, hand, library, scissors
- **Scissors folder** includes:
  - Force Visible toggle
  - Position X/Y/Z
  - Scale
  - Rotation X/Y/Z
  - Test Animation button
- "Log Values to Console" button for easy copy/paste

## Current Values
```javascript
// PSX
PSX_ENABLED: true
PSX_RESOLUTION: { width: 640, height: 480 }

// Rope
MOUTH_POSITION: (-0.17, 1.60, 0.05)
ROPE_SEGMENTS: 150
ROPE_TOTAL_LENGTH: 30

// 3D Hand
handScale: 0.38
handRotX: -0.1, handRotY: -3.142, handRotZ: -1.2

// Library
libraryPosition: (-1.1, -3.1, -12.1)
libraryScale: 1.44
libraryRotY: -0.65

// Scissors
scissorsPosition: (-2.40, 1.60, 0.00)
scissorsScale: 0.22
scissorsRotation: (-1.05, 0, 0.785)
CUT_DISTANCE: 0.3
SCISSORS_FADE_DURATION: 1.5
```

## Files
```
mouth-dream/
├── index.html              # Main HTML, loads libs + UI + fonts
├── game.js                 # All game logic (~2000 lines)
├── ammo.js                 # Ammo.js physics (local)
├── assets/
│   ├── jonathan-head.glb   # Head model (25MB)
│   ├── wizards_library.glb # Background (897KB, Draco)
│   ├── hand.glb            # 3D hand cursor
│   ├── tailors_scissors_opt.glb  # Scissors with animation (2.2MB, Draco)
│   ├── start_sound.mp3     # Start music (2:18)
│   ├── rope_pull_01-04.mp3 # Pull sound effects
│   └── fonts/
│       ├── Jacquard_12/    # Main title font
│       ├── New_Rocker/     # Numbers font
│       └── Castoro_Titling/ # Subtitle font
├── human-materials-ignore/ # Source files (not deployed)
└── *.md                    # Documentation
```

## Game Flow
1. Title screen: "Mouth Dream" with instructions
2. Click to start - music begins, title fades
3. Pull rope out as fast as possible (timer running)
4. Progress bar fills as rope comes out
5. At 90%, scissors fade in with mystical rotation
6. At 100%, "use the scissors" prompt appears
7. Grab scissors, move to mouth
8. Cut animation plays, rope detaches
9. 2 second pause to enjoy the empty mouth
10. Win screen fades in with final time
11. "pull again" jumps straight back in (music continues)

## Dev Server
```bash
cd mouth-dream
python3 -m http.server 8765
# Open http://localhost:8765
```

## Next Session TODO
1. Test full game flow on mobile
2. Add more sound effects (scissors snip, win sound?)
3. Consider adding high score storage
4. Polish any remaining visual details
