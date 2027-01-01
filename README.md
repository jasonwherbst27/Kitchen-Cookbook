# Kitchen Cookbook

A fast, offline-friendly personal cookbook web app for searching, browsing, and ingredient-matching across **10,831 modern and vintage recipes**—designed for phones, tablets, and desktops on the kitchen counter.

Built as a fast, privacy-first PWA with zero accounts and all personal data stored privately on your device (`localStorage`) with one-click JSON backup and restore. Looking for a quick, shareable overview to send to someone? See **[FEATURES.md](./FEATURES.md)**.

---

## Features

### Visual Ingredient Matching & Kitchen Pantry
- **What's In My Kitchen**: Tap botanical ingredient tiles or type any custom ingredient to instantly rank recipes by what you already have on hand.
- **Long-Press Required Ingredients**: Press and hold any ingredient tile or chip to mark it as required (★) so only recipes using it appear.
- **Match Modes**: Filter by **Any Match**, **Require All**, **Exact Pantry**, or **Missing 1–2** ingredients.
- **Collapsible Spice & Chile Rack + Custom Items**: Searchable rack covering everyday herbs, global spices, blends, **Mexican & Latin chiles**, **Asian hot peppers & pastes**, plus your own custom spices and peppers.
- **Photo Spice & Pepper Scanner**: Snap or upload up to 8 photos of your spice cabinet or dried chiles to detect items, review them grouped into **Peppers & Chiles**, **Spices, Herbs & Blends**, and **Custom Spices & Peppers**, and add them to your rack. Uses server-side AI Vision when hosted with a backend and automatically falls back to on-device OCR (`tesseract.js`) on GitHub Pages or offline.
- **Pantry Staples**: Toggle common staples (salt, pepper, oil, butter, flour, sugar, garlic, onion, etc.) assumed to be on hand, customizable item by item.

### Smart Browsing & Filtering
- **Collection Era**: Switch between **All (10,831)**, **Modern (4,514)**, and **Vintage (6,317)**.
- **Cooking Technique (16 techniques)**: Filter by **Sous Vide**, Baking, Roasting, Slow Cooking, Simmering & Stewing, Boiling & Poaching, Sautéing & Pan-Frying, Stir-Frying, Deep-Frying, Grilling & Broiling, Steaming, Pressure Cooking, Microwaving, No-Cook & Chilling, Pickling & Preserving, or Candy & Confectionery.
- **Category & Book / Source**: Narrow down by dish category or any of the 23 source cookbooks.
- **Surprise Me**: Pick a random recipe from your current filtered results.

### Hands-On Cook View
- **Interactive Ingredient & Step Checklists**: Tap ingredients as you gather them and steps as you finish them, with progress counts and a quick Clear button.
- **Serving Scaler & Unit Converter**: Instantly scale ingredient quantities (`½×`, `1×`, `2×`, `3×`) with clean fractions and convert between **Original**, **US**, and **Metric** units and temperatures.
- **Step-by-Step Cook Mode & Pinned Tabs**: Focus on one step at a time in full-screen mode, and pin multiple recipes into quick-switch tabs while cooking a full meal.
- **Simultaneous Multi-Timers**: Durations mentioned in recipe steps become one-tap countdown timers—plus custom named timers—in a floating dock that persists across recipe switches.
- **Sous Vide Support**: Custom immersion circulator icon, **Water Bath** temperature indicator, and step labels tailored to water-bath cooking (**Heat Bath**, **Bag & Seal**, **Sous Vide**).
- **Kitchen Comforts**: Keep Screen Awake (`Wake Lock` API), adjustable reading text size (`A` / `A+` / `A++`), and clean print layout.

### Meal Planning, Shopping & Personal Tracking (Saved Locally)
- **Weekly Meal Planner & Shopping List**: Schedule Breakfast, Lunch, and Dinner for the week and send missing ingredients straight to your grocery list (automatically excluding items already in your kitchen, pantry, and spice rack).
- **Favorites**, **Want to Cook**, and **Cooked Log**: Track favorite dishes, bookmark future meals, and log the date and meal (**Breakfast**, **Brunch**, **Lunch**, **Afternoon Tea**, **Snack**, **Appetizer**, **Dinner**, **Dessert**, **Late Night**, or **Holiday / Gathering**).
- **Collapsible My Notes & Cook Log**: Rolled up by default to keep recipes uncluttered; expand anytime to jot substitutions, spice tweaks, or cooking notes.
- **Add Your Own Recipes**: Use **+ Add Recipe** in the top bar to save personal recipes directly on your device—searchable and filterable alongside the built-in collection.
- **Backup / Restore & Offline PWA**: Export all personal data (including custom spices, meal plan, and shopping list) to JSON, load custom cookbook `.json` files, or install the app to your home screen for offline use.

---

## Built-In Recipe Collection

The bundled `public/recipes.json` contains **10,831 recipes** across **23 sources**:

| Collection | Sources | Recipes |
| :--- | :---: | :---: |
| **Wikibooks Cookbook** (Modern, CC BY-SA 4.0) | 1 | 3,794 |
| **Modern Kitchen Collections** (Crockpot, Milk Street, Jamie Oliver, Poultry) | 5 | 694 |
| **Sous Vide Kitchen Essentials** (Steaks, poultry, pork, seafood, eggs, sides, Crème Brûlée & desserts) | 1 | 26 |
| **Vintage Cookbooks** (16 classic 1880–1921 books via Project Gutenberg) | 16 | 6,317 |
| **Total** | **23** | **10,831** |

---

## Tech Stack

- **React 19** + **TypeScript**
- **Vite 8** (configured with `base: './'` for static & GitHub Pages hosting)
- **Tailwind CSS v4**
- **Lucide React** + custom botanical kitchen SVG icons (`src/components/KitchenIcons.tsx`)

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ (or Bun)

### Local Development
```bash
# Install dependencies
npm install

# Start the development server (http://localhost:3000)
npm run dev
```

### Type-Check & Production Build
```bash
# Run TypeScript type checks
npm run lint

# Build static production bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## Deploying to GitHub Pages

This project includes a ready-to-use GitHub Actions workflow (`.github/workflows/deploy.yml`) and relative asset paths (`base: './'` in `vite.config.ts`):

1. Push the repository to GitHub (on `main` or `master`).
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions** (not *Deploy from a branch*, because Vite must compile TypeScript/React into `dist/` before serving).
4. Push a commit (or click **Run workflow** under the **Actions** tab) and your site will build and publish automatically. No API keys or backend services are required.

---

## Project Structure

```text
├── public/
│   └── recipes.json              # Bundled 10,831-recipe cookbook dataset
├── src/
│   ├── App.tsx                   # Main responsive 1/2/3-pane workspace & local state
│   ├── config.ts                 # Pantry staples, 129-item spice/chile rack, meal times, techniques
│   ├── types.ts                  # TypeScript interfaces for recipes, logs, and filters
│   ├── components/
│   │   ├── AddRecipeModal.tsx    # Modal form to add & save personal recipes locally
│   │   ├── CookView.tsx          # Reading pane, timers, scaler, checklists, cook log & notes
│   │   ├── FilterSidebar.tsx     # Visual pantry picker, spice rack, staples & filters
│   │   ├── KitchenIcons.tsx      # Custom botanical SVG icons (including Sous Vide circulator)
│   │   └── RecipeList.tsx        # Paginated recipe feed with match badges & quick actions
│   ├── data/
│   │   └── sampleCookbook.ts     # Lightweight fallback preview if recipes.json is unavailable
│   └── utils/
│       ├── cookbookEngine.ts     # Indexing, accent-insensitive search, matching & ranking
│       ├── iconMapper.ts         # Ingredient/technique/step icon resolver, scaler & timer parser
│       └── storage.ts            # localStorage persistence & JSON backup/restore helpers
├── index.html
├── package.json
└── vite.config.ts
```

---

## Attribution & Data Sources

- **Wikibooks Cookbook** recipes are adapted from the [Wikibooks Cookbook](https://en.wikibooks.org/wiki/Cookbook:Table_of_Contents) and are licensed under [Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).
- **Vintage Cookbooks** (1880–1921) are sourced from public-domain texts made available through [Project Gutenberg](https://www.gutenberg.org/).
- All user-created recipes, notes, favorites, cook logs, and pantry selections stay strictly in your browser's local storage.
