import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { read, withoutComments } from "./helpers.mjs";

const dockerfile = () => withoutComments(read("backend/Dockerfile"));

describe("backend image", () => {
  it("builds in stages and runs on a small Node 22 image", () => {
    const text = dockerfile();

    assert.ok((text.match(/^FROM /gm) ?? []).length >= 2, "multi-stage");
    assert.match(text, /^FROM node:22-alpine/m);
  });

  it("installs exact dependencies and generates the Prisma client before compiling", () => {
    const text = dockerfile();

    assert.match(text, /npm ci/);
    assert.ok(
      text.indexOf("prisma generate") !== -1 &&
        text.indexOf("prisma generate") < text.indexOf("npm run build"),
      "prisma generate runs before npm run build",
    );
  });

  it("keeps development dependencies out of the final image", () => {
    const finalStage = dockerfile().split(/^FROM /m).pop();

    assert.match(finalStage, /npm ci --omit=dev/);
  });

  it("runs the compiled server as a non-root user on port 3000", () => {
    const finalStage = dockerfile().split(/^FROM /m).pop();

    assert.match(finalStage, /^USER node$/m);
    assert.match(finalStage, /^EXPOSE 3000$/m);
    assert.match(finalStage, /^CMD \["node", "dist\/server\.js"\]$/m);
  });

  it("checks its own health endpoint", () => {
    assert.match(dockerfile(), /HEALTHCHECK[\s\S]*\/api\/health/);
  });

  it("holds no secrets and never copies an env file", () => {
    const text = dockerfile();

    assert.doesNotMatch(text, /JWT_SECRET|postgresql:\/\//);
    assert.doesNotMatch(text, /COPY[^\n]*\.env/);
  });

  it("keeps secrets and build output out of the build context", () => {
    const ignored = read("backend/.dockerignore").split("\n");

    for (const entry of ["node_modules", ".env", ".env.*", "dist", ".git"]) {
      assert.ok(ignored.includes(entry), `.dockerignore lists ${entry}`);
    }
  });
});
