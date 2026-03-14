{
  "brand": {
    "name": "AIPOS Mission Control",
    "personality": [
      "mission-control / HUD",
      "disciplined and data-forward",
      "rewarding (gamified)",
      "calm intensity (no neon overload)",
      "trustworthy + precise"
    ],
    "north_star": "Feels like a personal spacecraft console: quiet black surfaces, crisp typography, colored score signals, and subtle motion that makes data feel alive."
  },
  "visual_style": {
    "layout_principles": [
      "Bento grid + card lattice (dashboard)",
      "F-pattern reading flow; left nav + top status bar",
      "High contrast dark UI with tinted panels (not flat black)",
      "Use thin 1px borders + soft glows for ‘instrument panel’ feel",
      "Use sparse, purposeful accent colors only for scores and state"
    ],
    "textures": {
      "noise_overlay": "Add a subtle grain/noise overlay (2–4% opacity) over the app background only. Keep cards clean.",
      "grid_overlay": "Optional: very subtle HUD grid (radial or cartesian) at 3–6% opacity in hero/top area only (<= 20% viewport)."
    }
  },
  "typography": {
    "font_pairing": {
      "display": {
        "name": "Space Grotesk",
        "usage": "H1 / big numbers / score labels",
        "google_fonts": "https://fonts.google.com/specimen/Space+Grotesk"
      },
      "body": {
        "name": "Manrope",
        "usage": "Body, UI labels, helper text",
        "google_fonts": "https://fonts.google.com/specimen/Manrope"
      },
      "mono": {
        "name": "IBM Plex Mono",
        "usage": "Timers, SMS parsing output, IDs, log rows",
        "google_fonts": "https://fonts.google.com/specimen/IBM+Plex+Mono"
      }
    },
    "scale_tailwind": {
      "h1": "text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight",
      "h2": "text-base md:text-lg font-medium text-muted-foreground",
      "section_title": "text-sm font-semibold tracking-wide uppercase text-muted-foreground",
      "body": "text-sm md:text-base leading-relaxed",
      "small": "text-xs text-muted-foreground",
      "metric_number": "text-3xl md:text-4xl font-semibold tabular-nums",
      "metric_label": "text-xs uppercase tracking-wider text-muted-foreground"
    },
    "numeric_rules": [
      "Use tabular numbers (tabular-nums) for all scores, timers, charts.",
      "Keep score decimals rare; prefer integers for dopamine clarity."
    ]
  },
  "color_system": {
    "mode": "dark-only (mission control)",
    "notes": [
      "Avoid purple (explicit rule for AI apps).",
      "Accents are teal/cyan + lime + amber + red; use them as signals, not decoration.",
      "Cards use slightly lifted charcoal with border; not pure black."
    ],
    "tokens_css_variables": {
      "apply_in": "/app/frontend/src/index.css (replace :root and .dark tokens to match below)",
      "css": ":root {\n  --background: 220 18% 6%;\n  --foreground: 210 20% 96%;\n\n  --card: 220 18% 9%;\n  --card-foreground: 210 20% 96%;\n\n  --popover: 220 18% 9%;\n  --popover-foreground: 210 20% 96%;\n\n  --primary: 184 84% 45%;\n  --primary-foreground: 220 18% 6%;\n\n  --secondary: 220 14% 14%;\n  --secondary-foreground: 210 20% 96%;\n\n  --muted: 220 12% 13%;\n  --muted-foreground: 215 16% 70%;\n\n  --accent: 184 45% 16%;\n  --accent-foreground: 210 20% 96%;\n\n  --destructive: 0 78% 56%;\n  --destructive-foreground: 210 20% 96%;\n\n  --border: 220 12% 18%;\n  --input: 220 12% 18%;\n  --ring: 184 84% 45%;\n\n  /* Chart palette (Recharts) */\n  --chart-1: 184 84% 45%; /* teal/cyan */\n  --chart-2: 92 78% 46%;  /* lime */\n  --chart-3: 41 92% 55%;  /* amber */\n  --chart-4: 0 78% 56%;   /* red */\n  --chart-5: 210 10% 58%; /* neutral */\n\n  --radius: 0.75rem;\n\n  /* Extra app tokens (custom) */\n  --hud-surface: 220 18% 8%;\n  --hud-surface-2: 220 16% 11%;\n  --hud-glow: 184 84% 45%;\n  --success: 92 78% 46%;\n  --warning: 41 92% 55%;\n  --danger: 0 78% 56%;\n\n  --shadow-elev-1: 0px 10px 30px hsl(220 30% 2% / 0.55);\n  --shadow-elev-2: 0px 18px 55px hsl(220 30% 2% / 0.65);\n}\n\n.dark {\n  /* Keep same as :root (dark-only app). */\n}",
      "tailwind_usage_examples": {
        "app_bg": "bg-[hsl(var(--background))] text-[hsl(var(--foreground))]",
        "panel": "bg-[hsl(var(--card))] border border-[hsl(var(--border))]",
        "glow_ring": "ring-1 ring-[hsl(var(--ring))]/30"
      }
    },
    "semantic_accents_for_scores": {
      "health": {
        "hsl": "184 84% 45%",
        "usage": "Sleep/hydration/activity - calming teal"
      },
      "focus": {
        "hsl": "92 78% 46%",
        "usage": "Deep work/focus sessions - energetic lime"
      },
      "finance": {
        "hsl": "41 92% 55%",
        "usage": "Budget discipline - amber"
      },
      "habits": {
        "hsl": "210 10% 58%",
        "usage": "Consistency - neutral steel"
      },
      "needs_attention": {
        "hsl": "0 78% 56%",
        "usage": "Over-budget / missed streak / poor sleep"
      }
    },
    "gradients": {
      "rules": [
        "Gradients only as subtle background accents (<=20% viewport).",
        "No saturated/dark gradients (no purple/pink, no harsh neon).",
        "Never apply gradients to reading-heavy surfaces."
      ],
      "allowed_examples": [
        {
          "name": "Top HUD wash",
          "css": "radial-gradient(800px 400px at 20% 0%, hsl(184 84% 45% / 0.12), transparent 60%), radial-gradient(700px 380px at 80% 0%, hsl(92 78% 46% / 0.08), transparent 55%)",
          "usage": "Only behind top header area"
        }
      ]
    }
  },
  "spacing_and_grid": {
    "container": {
      "desktop": "max-w-[1400px] mx-auto px-4 md:px-6",
      "page_gutters": "px-4 md:px-6",
      "vertical_rhythm": "space-y-6 md:space-y-8"
    },
    "dashboard_grid": {
      "mobile": "grid grid-cols-1 gap-4",
      "tablet": "md:grid-cols-6 md:gap-5",
      "desktop": "lg:grid-cols-12 lg:gap-6",
      "bento_map": [
        "Life Score ring: col-span-1 md:col-span-6 lg:col-span-5",
        "Domain score cards (4): col-span-1 md:col-span-6 lg:col-span-7 (2x2)",
        "Quick actions: full width below or right rail",
        "AI Brief: full width, collapsible on mobile"
      ]
    },
    "card_padding": "p-4 md:p-5",
    "radius": {
      "card": "rounded-xl",
      "controls": "rounded-lg",
      "chips": "rounded-full"
    }
  },
  "components": {
    "component_path": {
      "shadcn_primary": "/app/frontend/src/components/ui",
      "list": [
        "card.jsx",
        "button.jsx",
        "badge.jsx",
        "tabs.jsx",
        "progress.jsx",
        "table.jsx",
        "tooltip.jsx",
        "dropdown-menu.jsx",
        "sheet.jsx",
        "drawer.jsx",
        "dialog.jsx",
        "scroll-area.jsx",
        "separator.jsx",
        "select.jsx",
        "calendar.jsx",
        "checkbox.jsx",
        "switch.jsx",
        "slider.jsx",
        "textarea.jsx",
        "input.jsx",
        "sonner.jsx"
      ]
    },
    "navigation": {
      "pattern": "Left rail on desktop, bottom nav on mobile; top status bar for date + Life Score + quick add.",
      "shadcn": ["navigation-menu.jsx", "sheet.jsx", "dropdown-menu.jsx"],
      "mobile_behavior": "Use <Sheet> for nav; persistent bottom action bar for +Log / +Task / +Expense."
    },
    "cards": {
      "base_class": "rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-[var(--shadow-elev-1)]",
      "header": "flex items-start justify-between gap-3",
      "title": "text-sm font-semibold tracking-tight",
      "subtitle": "text-xs text-muted-foreground",
      "states": {
        "hover": "hover:border-[hsl(var(--ring))]/40 hover:shadow-[var(--shadow-elev-2)]",
        "focus": "focus-within:ring-1 focus-within:ring-[hsl(var(--ring))]/35"
      }
    },
    "life_score_ring": {
      "implementation": {
        "library": "Recharts (PieChart) OR custom SVG circular progress",
        "recommended": "Custom SVG for crisp ring + glow; reserve Recharts for timelines",
        "ring_style": "Thick ring (10–12px), rounded stroke-linecap, subtle outer glow with drop-shadow",
        "center": "Large number + label + trend arrow",
        "data-testid": "life-score-ring"
      },
      "micro_interactions": [
        "On hover: ring glow intensifies + center number scales to 1.02",
        "On score update: ring animates with ease-out (700ms) + confetti-free pulse (no emoji)"
      ]
    },
    "domain_score_cards": {
      "cards": [
        {
          "name": "Health Score",
          "accent": "--chart-1",
          "data-testid": "health-score-card"
        },
        {
          "name": "Focus Score",
          "accent": "--chart-2",
          "data-testid": "focus-score-card"
        },
        {
          "name": "Financial Discipline",
          "accent": "--chart-3",
          "data-testid": "financial-score-card"
        },
        {
          "name": "Habit Consistency",
          "accent": "--chart-5",
          "data-testid": "habit-score-card"
        }
      ],
      "ui": {
        "use": "Card + Progress + Badge",
        "progress_style": "Progress bar with soft glow; show 'Good/OK/Needs work' chip",
        "trend": "Tiny sparkline (Recharts LineChart) in the corner"
      }
    },
    "quick_actions": {
      "pattern": "Action cluster with 3–5 buttons: Log Water, Start Focus, Add Task, Paste SMS, Reflect.",
      "buttons": {
        "primary": "Button variant=default; teal fill; icon-left",
        "secondary": "Button variant=secondary; tinted surface",
        "ghost": "Button variant=ghost for tertiary"
      },
      "data-testid_examples": [
        "quick-action-log-water-button",
        "quick-action-start-focus-button",
        "quick-action-add-task-button",
        "quick-action-parse-sms-button",
        "quick-action-evening-reflection-button"
      ]
    },
    "ai_coach_panel": {
      "pattern": "Tabs: Morning Brief / Midday Check / Evening Reflection; each tab shows last run + CTA.",
      "shadcn": ["tabs.jsx", "textarea.jsx", "button.jsx", "scroll-area.jsx"],
      "tone": "Short, directive, calm. Use bullets, timestamp chips (Badge).",
      "data-testid": [
        "ai-coach-tabs",
        "ai-coach-generate-button",
        "ai-coach-history-list"
      ]
    },
    "expenses_sms_parser": {
      "pattern": "Left: SMS paste input; Right: parsed table with category chips and confidence indicator.",
      "shadcn": ["textarea.jsx", "table.jsx", "badge.jsx", "select.jsx", "dialog.jsx"],
      "details": [
        "Use monospace for raw SMS input (IBM Plex Mono).",
        "Parsed rows show merchant, amount, category, date, confidence (0–100).",
        "Allow 'Edit' in a Dialog with select category + amount input."
      ],
      "data-testid": [
        "expense-sms-input",
        "expense-parse-button",
        "expense-parsed-table",
        "expense-edit-dialog"
      ]
    },
    "habits": {
      "pattern": "List of habits with checkbox + streak + last done; weekly mini grid.",
      "shadcn": ["checkbox.jsx", "card.jsx", "badge.jsx", "tooltip.jsx"],
      "streak_visual": "Use tiny flame-like indicator via icon (lucide) + number; no emoji.",
      "data-testid": [
        "habit-list",
        "habit-item-checkbox",
        "habit-streak-count"
      ]
    },
    "productivity": {
      "focus_timer": {
        "style": "Large timer in mono, surrounded by a ring + subtle tick marks.",
        "controls": "Start/Pause/End buttons; add Session Tag select",
        "shadcn": ["button.jsx", "select.jsx", "card.jsx"],
        "data-testid": [
          "focus-timer",
          "focus-timer-start-button",
          "focus-timer-pause-button",
          "focus-timer-end-button"
        ]
      },
      "tasks": {
        "pattern": "Command palette-like quick add + task table; filters as badges.",
        "shadcn": ["command.jsx", "table.jsx", "badge.jsx", "checkbox.jsx"],
        "data-testid": [
          "task-quick-add",
          "task-table",
          "task-filter"
        ]
      }
    },
    "health_tracking": {
      "sleep": {
        "pattern": "Log sleep with time range + quality slider.",
        "shadcn": ["calendar.jsx", "slider.jsx", "input.jsx"],
        "data-testid": ["sleep-log-form", "sleep-quality-slider"]
      },
      "water": {
        "pattern": "Large + button to add 250ml; progress to daily goal.",
        "shadcn": ["button.jsx", "progress.jsx"],
        "data-testid": ["water-add-250ml-button", "water-goal-progress"]
      }
    },
    "timeline_and_insights": {
      "charts": {
        "library": "Recharts",
        "patterns": [
          "7d/30d toggle (Tabs)",
          "Multi-line chart for scores",
          "Area chart for Life Score with subtle fill (opacity 0.08–0.14)"
        ],
        "empty_state": "Use Skeleton + guidance text; never show blank chart.",
        "data-testid": ["score-timeline-chart", "timeline-range-tabs"]
      },
      "insight_cards": {
        "pattern": "Cards with 'Pattern' title + evidence bullets + recommendation CTA.",
        "shadcn": ["card.jsx", "badge.jsx", "button.jsx"],
        "data-testid": ["insight-card", "insight-apply-recommendation-button"]
      }
    }
  },
  "motion_and_microinteractions": {
    "library": {
      "recommended": "framer-motion",
      "install": "npm i framer-motion",
      "usage": "Use for page transitions, card entrance, ring score change animations"
    },
    "principles": [
      "Motion should communicate state: logging success, score improving, new AI brief arrival.",
      "Use short durations (120–220ms) for hovers; longer (450–800ms) for score/timeline animations.",
      "Prefer opacity/translate for entrances; avoid excessive scaling." 
    ],
    "interactions": {
      "buttons": {
        "hover": "bg shift + subtle glow; no transform-breaking 'transition: all'",
        "press": "active:scale-[0.98]",
        "focus": "focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))]/50 focus-visible:ring-offset-0"
      },
      "cards": {
        "hover": "border brighten + shadow deepen",
        "enter": "stagger 50ms per card on dashboard load"
      },
      "charts": {
        "tooltip": "Use shadcn Tooltip + Recharts tooltip; fade-in 120ms",
        "cursor": "Soft vertical cursor line in ring color at 30% opacity"
      }
    },
    "scroll": {
      "pattern": "Top header slightly compresses on scroll (height -8px) and increases blur."
    }
  },
  "accessibility": {
    "contrast": [
      "All text must meet WCAG AA: body text 4.5:1, large text 3:1.",
      "Muted text still needs readability on card surfaces; keep muted >= 70% lightness in HSL tokens."
    ],
    "focus": "Always visible focus rings (no removing outlines).",
    "reduced_motion": "Respect prefers-reduced-motion: disable entrance animations and ring tweening.",
    "targets": "Touch targets >= 44px; keep bottom action bar buttons large on mobile."
  },
  "data_density_and_empty_states": {
    "dashboard_should_not_feel_empty": [
      "Use Skeleton placeholders for first load.",
      "Show last 24h micro-metrics (sleep hours, water %, focus minutes, spend today) as tiny chips.",
      "Always show at least one 'Next best action' card from AI Coach."
    ],
    "skeleton": {
      "shadcn": "skeleton.jsx",
      "pattern": "Mimic final layout; animate shimmer subtle (opacity only)"
    }
  },
  "iconography": {
    "library": "lucide-react (already typical with shadcn)",
    "rules": [
      "No emoji icons.",
      "Use consistent stroke width (1.5–1.75).",
      "Score states: use simple arrow up/down icons." 
    ]
  },
  "images": {
    "image_urls": [
      {
        "category": "background-texture",
        "description": "Abstract texture for optional onboarding/empty states (use as blurred backdrop only, 10–15% opacity).",
        "url": "https://images.unsplash.com/photo-1704495463743-0ddf1dd2b5c8?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      },
      {
        "category": "hud-abstract-accent",
        "description": "Use as blurred card header accent image (only for 1-2 hero areas, not everywhere).",
        "url": "https://images.unsplash.com/photo-1602086931310-564ffbf27db9?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      },
      {
        "category": "ambient-tech",
        "description": "Optional for marketing/about screen; keep within a small frame and dim heavily.",
        "url": "https://images.unsplash.com/photo-1617348523950-66b425e5c66b?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85"
      }
    ]
  },
  "implementation_notes_for_js_files": {
    "imports": {
      "shadcn": "import { Button } from './components/ui/button' (and similarly for others)",
      "named_exports": "UI components are named exports; pages are default exports"
    },
    "data_testid_policy": {
      "rule": "Every button/input/link/tab/checkbox/toggle and key metrics text MUST have data-testid.",
      "examples": [
        "data-testid=\"life-score-value\"",
        "data-testid=\"dashboard-latest-brief\"",
        "data-testid=\"timeline-range-30d-tab\""
      ]
    }
  },
  "instructions_to_main_agent": [
    "Replace the default CRA-centered App.css patterns; do not center the whole app container.",
    "Make the app dark-only by setting the new tokens in index.css; ensure body uses bg-background/text-foreground.",
    "Use a persistent layout shell: left rail (desktop) + top status bar + content area; mobile uses Sheet nav + bottom quick actions.",
    "Implement Life Score ring as custom SVG (preferred) with glow + animated stroke-dashoffset; use Recharts for timeline charts.",
    "Gamification: show score labels (Good/OK/Needs work) using Badge with semantic colors; keep reward subtle (pulse, not confetti).",
    "Add Skeletons for all panels on initial load to avoid empty dashboard.",
    "Strictly apply data-testid on all interactive and key informational elements (kebab-case).",
    "No purple. No heavy gradients. Only mild background washes in top header area <=20% viewport."
  ],
  "appendix_general_ui_ux_design_guidelines": "<General UI UX Design Guidelines>  \n    - You must **not** apply universal transition. Eg: `transition: all`. This results in breaking transforms. Always add transitions for specific interactive elements like button, input excluding transforms\n    - You must **not** center align the app container, ie do not add `.App { text-align: center; }` in the css file. This disrupts the human natural reading flow of text\n   - NEVER: use AI assistant Emoji characters like`🤖🧠💭💡🔮🎯📚🎭🎬🎪🎉🎊🎁🎀🎂🍰🎈🎨🎰💰💵💳🏦💎🪙💸🤑📊📈📉💹🔢🏆🥇 etc for icons. Always use **FontAwesome cdn** or **lucid-react** library already installed in the package.json\n\n **GRADIENT RESTRICTION RULE**\nNEVER use dark/saturated gradient combos (e.g., purple/pink) on any UI element.  Prohibited gradients: blue-500 to purple 600, purple 500 to pink-500, green-500 to blue-500, red to pink etc\nNEVER use dark gradients for logo, testimonial, footer etc\nNEVER let gradients cover more than 20% of the viewport.\nNEVER apply gradients to text-heavy content or reading areas.\nNEVER use gradients on small UI elements (<100px width).\nNEVER stack multiple gradient layers in the same viewport.\n\n**ENFORCEMENT RULE:**\n    • Id gradient area exceeds 20% of viewport OR affects readability, **THEN** use solid colors\n\n**How and where to use:**\n   • Section backgrounds (not content backgrounds)\n   • Hero section header content. Eg: dark to light to dark color\n   • Decorative overlays and accent elements only\n   • Hero section with 2-3 mild color\n   • Gradients creation can be done for any angle say horizontal, vertical or diagonal\n\n- For AI chat, voice application, **do not use purple color. Use color like light green, ocean blue, peach orange etc**\n\n</Font Guidelines>\n\n- Every interaction needs micro-animations - hover states, transitions, parallax effects, and entrance animations. Static = dead. \n   \n- Use 2-3x more spacing than feels comfortable. Cramped designs look cheap.\n\n- Subtle grain textures, noise overlays, custom cursors, selection states, and loading animations: separates good from extraordinary.\n   \n- Before generating UI, infer the visual style from the problem statement (palette, contrast, mood, motion) and immediately instantiate it by setting global design tokens (primary, secondary/accent, background, foreground, ring, state colors), rather than relying on any library defaults. Don't make the background dark as a default step, always understand problem first and define colors accordingly\n    Eg: - if it implies playful/energetic, choose a colorful scheme\n           - if it implies monochrome/minimal, choose a black–white/neutral scheme\n\n**Component Reuse:**\n\t- Prioritize using pre-existing components from src/components/ui when applicable\n\t- Create new components that match the style and conventions of existing components when needed\n\t- Examine existing components to understand the project's component patterns before creating new ones\n\n**IMPORTANT**: Do not use HTML based component like dropdown, calendar, toast etc. You **MUST** always use `/app/frontend/src/components/ui/ ` only as a primary components as these are modern and stylish component\n\n**Best Practices:**\n\t- Use Shadcn/UI as the primary component library for consistency and accessibility\n\t- Import path: ./components/[component-name]\n\n**Export Conventions:**\n\t- Components MUST use named exports (export const ComponentName = ...)\n\t- Pages MUST use default exports (export default function PageName() {...})\n\n**Toasts:**\n  - Use `sonner` for toasts\"\n  - Sonner component are located in `/app/src/components/ui/sonner.tsx`\n\nUse 2–4 color gradients, subtle textures/noise overlays, or CSS-based noise to avoid flat visuals.\n</General UI UX Design Guidelines>"
}
