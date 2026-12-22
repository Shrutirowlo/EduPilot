// Comprehensive Game Registry for EduMindAI Play & Progress

export const GAME_REGISTRY = [
  {
    id: 'snake',
    title: 'Neon Snake',
    tagline: 'Cybernetic Reflex Training',
    category: 'Arcade Classic',
    difficulty: 'Dynamic (Speed ramps)',
    thumbnailGradient: 'from-emerald-500/20 via-teal-500/10 to-indigo-900/40',
    accentColor: '#10B981',
    description:
      'Control the high-velocity neural snake to collect glowing quantum data orbs. Tail length expands and speed escalates with every byte consumed.',
    instructions: [
      'Use Arrow Keys or WASD (or on-screen D-pad) to steer.',
      'Collect green Quantum Orbs (+10 pts) and rare Golden Cores (+30 pts).',
      'Avoid colliding with the matrix perimeter borders or your own tail.',
      'Game over occurs upon collision. Personal best score updates automatically.'
    ],
    controls: 'Arrow Keys, WASD, or Touch D-Pad',
    baseRewardXP: 20,
    pbBonusXP: 10
  },
  {
    id: '2048',
    title: 'Nexus 2048',
    tagline: 'Strategic Numerical Synthesis',
    category: 'Logic Puzzle',
    difficulty: 'Intermediate',
    thumbnailGradient: 'from-amber-500/20 via-orange-500/10 to-indigo-900/40',
    accentColor: '#F59E0B',
    description:
      'Slide algorithmic data blocks across the 4x4 neural grid. When two identical numerical clusters collide, they merge into an evolved power of two.',
    instructions: [
      'Swipe or use Arrow Keys / WASD to glide all tiles across the grid simultaneously.',
      'Tiles with identical numbers collapse into their sum (2 + 2 = 4, 4 + 4 = 8, etc.).',
      'A new tile (2 or 4) spawns after every valid move.',
      'Synthesize the legendary 2048 tile to achieve Nexus Master rank!'
    ],
    controls: 'Arrow Keys, WASD, or Touch Swipe',
    baseRewardXP: 20,
    pbBonusXP: 10
  },
  {
    id: 'memory',
    title: 'Neural Matrix Match',
    tagline: 'Working Memory Calibration',
    category: 'Cognitive Science',
    difficulty: 'Configurable (12, 16, or 20 Cards)',
    thumbnailGradient: 'from-indigo-500/20 via-purple-500/10 to-slate-900/40',
    accentColor: '#6366F1',
    description:
      'Challenge and elevate short-term spatial memory. Flip neural cards to reveal encrypted icon pairs and match all sets in minimal turns.',
    instructions: [
      'Click or tap any two cards to flip them face-up.',
      'If the symbols match, they remain permanently unlocked.',
      'If they mismatch, both cards flip back down after a brief glance.',
      'Clear the entire board as swiftly and with as few moves as possible.'
    ],
    controls: 'Click or Tap to Flip',
    baseRewardXP: 20,
    pbBonusXP: 10
  },
  {
    id: 'breakout',
    title: 'Quantum Breakout',
    tagline: 'Kinetic Angle Deflection',
    category: 'Physics Arcade',
    difficulty: 'Adaptive',
    thumbnailGradient: 'from-cyan-500/20 via-blue-500/10 to-indigo-950/40',
    accentColor: '#06B6D4',
    description:
      'Shatter cybersecurity firewalls and encryption bricks with high-energy quantum particle deflectors. Realistic kinetic deflection angles.',
    instructions: [
      'Move paddle using Left/Right Arrow keys, A/D, or mouse/finger drag.',
      'Bounce the quantum sphere into the firewall brick matrix.',
      'Angle of ball deflection depends on where it impacts the paddle.',
      'Clear all rows to win. You begin with 3 deflector energy shields (lives).'
    ],
    controls: 'Arrow Keys / A-D or Mouse / Touch Drag',
    baseRewardXP: 20,
    pbBonusXP: 10
  },
  {
    id: 'maze',
    title: 'Cyber Maze Quest',
    tagline: 'Spatial Navigation & Algorithm Search',
    category: 'Spatial Exploration',
    difficulty: '3 Grid Sizes (9x9, 13x13, 17x17)',
    thumbnailGradient: 'from-rose-500/20 via-fuchsia-500/10 to-indigo-950/40',
    accentColor: '#F43F5E',
    description:
      'Procedurally generated labyrinth generated using recursive depth-first backtracking. Navigate from the origin node to the radiant extraction portal.',
    instructions: [
      'Navigate your node avatar using Arrow Keys, WASD, or On-Screen Virtual D-pad.',
      'Explore paths through the procedurally randomized digital labyrinth.',
      'Reach the glowing emerald Extraction Portal in minimal steps and time.',
      'Procedural generation ensures a brand new maze layout on every replay!'
    ],
    controls: 'Arrow Keys, WASD, or Touch D-Pad',
    baseRewardXP: 20,
    pbBonusXP: 10
  }
];

export const ACHIEVEMENTS_REGISTRY = [
  {
    id: 'first_step',
    title: 'Initiate Scholar',
    description: 'Enrolled in the EduMindAI cognitive ecosystem.',
    icon: 'Sparkles',
    color: 'from-indigo-500 to-indigo-700',
    xpReward: 15
  },
  {
    id: 'first_focus',
    title: 'Focus Starter',
    description: 'Successfully completed your first 25-minute Pomodoro focus quest.',
    icon: 'Flame',
    color: 'from-amber-500 to-orange-600',
    xpReward: 25
  },
  {
    id: 'goal_master',
    title: 'Daily Goal Champion',
    description: 'Achieved the complete 4-session daily study quota and unlocked arcade gaming.',
    icon: 'Trophy',
    color: 'from-emerald-500 to-teal-700',
    xpReward: 30
  },
  {
    id: 'first_game',
    title: 'Mind Reset',
    description: 'Played a cognitive arcade game during a rewarded productivity break.',
    icon: 'Gamepad2',
    color: 'from-purple-500 to-indigo-800',
    xpReward: 15
  },
  {
    id: 'personal_best',
    title: 'Limit Breaker',
    description: 'Shattered your personal record in any game in the library.',
    icon: 'Zap',
    color: 'from-cyan-400 to-blue-600',
    xpReward: 20
  },
  {
    id: 'streak_seven',
    title: 'Consistency Titan',
    description: 'Maintained a verified 7-day daily study focus quest streak.',
    icon: 'ShieldCheck',
    color: 'from-rose-500 to-pink-700',
    xpReward: 50
  }
];

export const DAILY_MISSIONS = [
  {
    id: 'two_games',
    title: 'Double Calibration',
    description: 'Complete 2 game sessions in the Arcade Library.',
    target: 2,
    xp: 25,
    icon: 'Gamepad2'
  },
  {
    id: 'beat_pb',
    title: 'Peak Performer',
    description: 'Beat any existing personal best score.',
    target: 1,
    xp: 25,
    icon: 'Zap'
  },
  {
    id: 'deep_focus',
    title: 'Deep Mind Flow',
    description: 'Complete at least 1 validated focus session today.',
    target: 1,
    xp: 25,
    icon: 'Clock'
  },
  {
    id: 'puzzle_solver',
    title: 'Algorithmic Thinker',
    description: 'Play a round of Nexus 2048 or Cyber Maze Quest.',
    target: 1,
    xp: 25,
    icon: 'Puzzle'
  }
];
