const test = require("tap").test;
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

test("lockfile guard rejects affected versions and allows clean versions", (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "lockfile-guard-"));
  t.teardown(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, "example"));
  const script = path.resolve(__dirname, "../scripts/check-lockfiles.cjs");
  const lockfiles = ["package-lock.json", "example/package-lock.json"];
  const cases = [
    ["keyv", "6.0.0", "5.6.0"],
    ["flat-cache", "6.1.24", "6.1.23"],
    ["file-entry-cache", "11.1.6", "11.1.5"],
    ["cacheable", "2.5.1", "2.5.0"],
    ["@cacheable/memory", "2.2.1", "2.2.0"],
    ["@cacheable/utils", "2.5.1", "2.5.0"],
  ];

  for (const [name, affected, clean] of cases) {
    for (const lockfile of lockfiles) {
      for (const prefix of [
        "node_modules/",
        "node_modules/parent/node_modules/",
      ]) {
        for (const version of [affected, clean]) {
          for (const file of lockfiles) {
            const packages =
              file === lockfile ? { [prefix + name]: { version } } : {};
            fs.writeFileSync(
              path.join(cwd, file),
              JSON.stringify({ lockfileVersion: 3, packages }),
            );
          }
          const result = spawnSync(process.execPath, [script], {
            cwd,
            encoding: "utf8",
          });
          const label = `${lockfile}: ${prefix}${name}@${version}`;
          if (version === affected) {
            t.equal(result.status, 1, label);
            t.match(
              result.stderr,
              `${lockfile} contains known malicious package ${name}@${version}`,
              label,
            );
          } else {
            t.equal(result.status, 0, label);
          }
        }
      }
    }
  }
  t.end();
});
