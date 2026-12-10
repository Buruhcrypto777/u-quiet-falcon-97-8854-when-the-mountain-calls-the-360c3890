// When the Mountain Calls — entrypoint that assembles the submission bundle.
//
// What this script does, in order:
//   1. Works out where the finished bundle should land.
//   2. Copies the playable game and its screenshots into that folder.
//   3. Asks the vendored dossier builder to check the bundle against the
//      size limits and write dossier.json.
//
// It runs on plain Node 22 with nothing but the standard library, and it
// lives at the root of the repository next to the game/ and screenshots/
// folders it stages.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// Folder this file lives in. The game and screenshots sit beside it, so
// every source path below is resolved from here rather than from wherever
// the command happened to be launched.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// The limits the dossier builder enforces. These numbers come straight
// from the bounty scorer's gate.json, so they must stay exactly as listed.
// Built fresh on each call so no caller can mutate a shared object.
function capsForBuild(): DossierCaps {
  return {
    text_max_bytes: 163840,
    screenshots: {
      max: 4,
      max_bytes: 262144,
    },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
}

// Where the bundle goes. The harness sets MAKEFUN_OUTPUT_DIR; running the
// script by hand falls back to /output.
function resolveOutputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

// Copy one folder from the repo into the bundle, creating the destination
// first. Screenshots are optional — the game itself is not.
function stageFolder(fromDir: string, toDir: string, required: boolean): void {
  if (!existsSync(fromDir)) {
    if (required) {
      throw new Error(`required folder is missing: ${fromDir}`);
    }
    return;
  }
  mkdirSync(toDir, { recursive: true });
  cpSync(fromDir, toDir, { recursive: true });
}

// Ask the vendored builder to validate the staged bundle against the
// caps and write dossier.json next to it. The builder reads the files
// back from disk, so this runs only after staging is finished.
function writeDossier(outDir: string): void {
  const dossier = buildDossier(outDir, capsForBuild());
  writeFileSync(join(outDir, "dossier.json"), dossier);
}

// Build the bundle and return the path it was written to.
function assembleBundle(): string {
  const outDir = resolveOutputDir();

  mkdirSync(outDir, { recursive: true });
  stageFolder(join(repoRoot, "game"), join(outDir, "game"), true);
  stageFolder(join(repoRoot, "screenshots"), join(outDir, "screenshots"), false);

  writeDossier(outDir);

  return outDir;
}

try {
  const builtAt = assembleBundle();
  console.log(`bundle written to ${builtAt}`);
} catch (error) {
  if (error instanceof DossierError) {
    // A failed validation is a failed build: say why, then stop.
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
