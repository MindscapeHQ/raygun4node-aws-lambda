const fs = require("node:fs");

// Campaign versions for the six affected package names in our dependency tree.
// https://socket.dev/supply-chain-attacks/keyv-and-cacheable-compromise
const blocked = new Map([
  ["keyv", "6.0.0"],
  ["flat-cache", "6.1.24"],
  ["file-entry-cache", "11.1.6"],
  ["cacheable", "2.5.1"],
  ["@cacheable/memory", "2.2.1"],
  ["@cacheable/utils", "2.5.1"],
]);

for (const lockfile of ["package-lock.json", "example/package-lock.json"]) {
  const lock = JSON.parse(fs.readFileSync(lockfile, "utf8"));
  for (const [path, metadata] of Object.entries(lock.packages)) {
    for (const [name, version] of blocked) {
      const packagePath = `node_modules/${name}`;
      if (
        (path === packagePath || path.endsWith(`/${packagePath}`)) &&
        metadata.version === version
      ) {
        throw new Error(
          `${lockfile} contains known malicious package ${name}@${version}`,
        );
      }
    }
  }
}
