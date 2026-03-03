import { writeFile, mkdir } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const LOGOS_DIR = join(ROOT, "src", "assets", "logos");
const MANIFEST_PATH = join(ROOT, "src", "data", "tech-logos.generated.json");

const tech = [
  { title: "Python", search: "Python" },
  { title: "Pandas", search: "Pandas" },
  { title: "NumPy", search: "NumPy" },
  { title: "Jupyter", search: "Jupyter" },
  { title: "PostgreSQL", search: "PostgreSQL" },
  { title: "Docker", search: "Docker" },
  { title: "Git", search: "Git" },
];

const API = "https://api.svgl.app";

const DEVICON_FALLBACKS = {
  Pandas: "https://raw.githubusercontent.com/devicons/devicon/master/icons/pandas/pandas-original.svg",
  NumPy: "https://raw.githubusercontent.com/devicons/devicon/master/icons/numpy/numpy-original.svg",
  Jupyter: "https://raw.githubusercontent.com/devicons/devicon/master/icons/jupyter/jupyter-original.svg",
};

function safeName(title) {
  return title.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function normalize(str) {
  return str.toLowerCase().replace(/[\s\-_.]/g, "");
}

async function fetchSvg(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.text();
}

async function searchApi(query) {
  const url = `${API}?search=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 429) {
      console.log(`  ⟳ Rate limited, waiting 5s...`);
      await new Promise((r) => setTimeout(r, 5000));
      const retry = await fetch(url);
      if (!retry.ok) return [];
      const data = await retry.json();
      return Array.isArray(data) ? data : [];
    }
    return [];
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

function findBestMatch(results, techTitle) {
  const norm = normalize(techTitle);

  const exact = results.find((r) => normalize(r.title) === norm);
  if (exact) return exact;

  const includes = results.find((r) => normalize(r.title).includes(norm));
  if (includes) return includes;

  if (techTitle === "Git") {
    const gitOnly = results.find(
      (r) => normalize(r.title) === "git"
    );
    if (gitOnly) return gitOnly;
  }

  return results[0] || null;
}

async function processItem(item) {
  const safe = safeName(item.title);
  const entry = { title: item.title, light: null, dark: null };

  try {
    let results = await searchApi(item.search);

    if (!results.length && item.title === "PostgreSQL") {
      console.log(`  ⟳ Retrying with "postgres"...`);
      results = await searchApi("postgres");
    }

    if (!results.length) {
      if (DEVICON_FALLBACKS[item.title]) {
        console.log(`  ⟳ Using devicon fallback for "${item.title}"...`);
        const svg = await fetchSvg(DEVICON_FALLBACKS[item.title]);
        const filePath = join(LOGOS_DIR, `${safe}.svg`);
        await writeFile(filePath, svg, "utf-8");
        entry.light = `/src/assets/logos/${safe}.svg`;
        return entry;
      }
      console.warn(`  ⚠ No results for "${item.title}"`);
      return entry;
    }

    const match = findBestMatch(results, item.title);
    if (!match) {
      console.warn(`  ⚠ No good match for "${item.title}"`);
      return entry;
    }

    console.log(`  ✓ Matched: "${match.title}"`);

    const route = match.route;

    if (typeof route === "string") {
      const svg = await fetchSvg(route);
      const filePath = join(LOGOS_DIR, `${safe}.svg`);
      await writeFile(filePath, svg, "utf-8");
      entry.light = `/src/assets/logos/${safe}.svg`;
    } else if (route && typeof route === "object") {
      if (route.light) {
        const svg = await fetchSvg(route.light);
        const filePath = join(LOGOS_DIR, `${safe}.svg`);
        await writeFile(filePath, svg, "utf-8");
        entry.light = `/src/assets/logos/${safe}.svg`;
      }
      if (route.dark) {
        const svg = await fetchSvg(route.dark);
        const filePath = join(LOGOS_DIR, `${safe}-dark.svg`);
        await writeFile(filePath, svg, "utf-8");
        entry.dark = `/src/assets/logos/${safe}-dark.svg`;
      }
    }
  } catch (err) {
    console.error(`  ✗ Error for "${item.title}": ${err.message}`);
  }

  return entry;
}

async function main() {
  await mkdir(LOGOS_DIR, { recursive: true });

  console.log("Fetching logos from SVGL...\n");

  const manifest = [];
  const warnings = [];

  for (const item of tech) {
    console.log(`→ ${item.title}`);
    const entry = await processItem(item);
    manifest.push(entry);

    if (!entry.light && !entry.dark) {
      warnings.push(item.title);
    }
  }

  await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf-8");
  console.log(`\n✓ Manifest written to ${MANIFEST_PATH}`);

  if (warnings.length) {
    console.warn(`\n⚠ Missing logos for: ${warnings.join(", ")}`);
  }

  console.log("\nDone!");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
