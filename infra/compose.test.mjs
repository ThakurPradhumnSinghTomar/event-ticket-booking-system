import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { read, withoutComments } from "./helpers.mjs";

const compose = () => withoutComments(read("docker-compose.yml"));

/** The text of one top-level service block. */
function service(name) {
  const match = compose().match(
    new RegExp(`^  ${name}:\\n((?:    .*\\n|\\n)+)`, "m"),
  );

  assert.ok(match, `service ${name} is defined`);

  return match[1];
}

describe("docker compose", () => {
  it("defines the backend and the frontend", () => {
    assert.match(compose(), /^services:/m);
    service("backend");
    service("frontend");
  });

  it("builds each service from its own folder", () => {
    assert.match(service("backend"), /context: \.\/backend/);
    assert.match(service("frontend"), /context: \.\/frontend/);
  });

  it("reads backend settings from an untracked env file", () => {
    assert.match(service("backend"), /env_file:\s*\n\s*- \.\/backend\/\.env/);
  });

  it("uses the external Neon database instead of a local Postgres", () => {
    assert.doesNotMatch(compose(), /image: postgres|\n  (db|postgres|database):/);
  });

  it("keeps secrets out of the compose file", () => {
    assert.doesNotMatch(compose(), /JWT_SECRET|postgresql:\/\/|ADMIN_PASSWORD/);
  });

  it("publishes only the frontend; the backend is reached through nginx", () => {
    assert.match(service("frontend"), /ports:\s*\n\s*- "\$\{FRONTEND_PORT:-8080\}:80"/);
    assert.doesNotMatch(service("backend"), /^    ports:/m);
  });

  it("starts the frontend only after the backend is healthy", () => {
    assert.match(
      service("frontend"),
      /depends_on:\s*\n\s*backend:\s*\n\s*condition: service_healthy/,
    );
  });

  it("restarts both services unless they are stopped on purpose", () => {
    assert.match(service("backend"), /restart: unless-stopped/);
    assert.match(service("frontend"), /restart: unless-stopped/);
  });

  it("offers migrate and seed-admin as opt-in tools, not part of a normal start", () => {
    for (const name of ["migrate", "seed-admin"]) {
      const block = service(name);

      assert.match(block, /profiles:\s*\n\s*- tools/);
      assert.match(block, /target: build/);
      assert.match(block, /env_file:\s*\n\s*- \.\/backend\/\.env/);
    }
    assert.match(service("migrate"), /prisma migrate deploy/);
    assert.match(service("seed-admin"), /seed-admin\.cli\.ts/);
  });
});
