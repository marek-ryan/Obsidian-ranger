import { copyFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import process from "process";

const vault = process.env.OBSIDIAN_VAULT;
if (!vault) {
	console.error("Set OBSIDIAN_VAULT to the vault root, e.g. OBSIDIAN_VAULT=~/notes npm run deploy");
	process.exit(1);
}

if (!existsSync(join(vault, ".obsidian"))) {
	console.error(`${vault} is not an Obsidian vault (no .obsidian folder)`);
	process.exit(1);
}

const target = join(vault, ".obsidian", "plugins", "obsidian-ranger");
mkdirSync(target, { recursive: true });
for (const file of ["main.js", "manifest.json", "styles.css"]) {
	copyFileSync(file, join(target, file));
}
console.log(`Deployed to ${target}`);
