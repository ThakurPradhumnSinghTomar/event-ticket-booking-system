import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { read, withoutComments } from "./helpers.mjs";

const dockerfile = () => withoutComments(read("frontend/Dockerfile"));
const nginx = () => withoutComments(read("frontend/nginx.conf"));

describe("frontend image", () => {
  it("builds the app with Node 22 and serves it with nginx", () => {
    const text = dockerfile();
    const stages = text.split(/^FROM /m).slice(1);

    assert.ok(stages.length >= 2, "multi-stage");
    assert.match(stages[0], /^node:22-alpine/);
    assert.match(stages.at(-1), /^nginx:/);
    assert.match(text, /npm ci/);
    assert.match(text, /npm run build/);
  });

  it("points the app at the same-origin /api unless told otherwise", () => {
    const text = dockerfile();

    assert.match(text, /^ARG VITE_API_URL=\/api$/m);
    assert.match(text, /^ENV VITE_API_URL=\$VITE_API_URL$/m);
    assert.ok(
      text.indexOf("ENV VITE_API_URL") < text.indexOf("npm run build"),
      "the API URL is set before the build",
    );
  });

  it("ships only the built files and the nginx config", () => {
    const finalStage = dockerfile().split(/^FROM /m).pop();

    assert.match(finalStage, /COPY --from=build [^\n]*\/dist \/usr\/share\/nginx\/html/);
    assert.match(finalStage, /COPY nginx\.conf \/etc\/nginx\/conf\.d\/default\.conf/);
    assert.match(finalStage, /^EXPOSE 80$/m);
    assert.match(finalStage, /HEALTHCHECK/);
  });

  it("holds no secrets", () => {
    assert.doesNotMatch(dockerfile(), /JWT_SECRET|postgresql:\/\/|COPY[^\n]*\.env/);
  });

  it("serves index.html for client-side routes", () => {
    assert.match(nginx(), /try_files \$uri \$uri\/ \/index\.html;/);
  });

  it("proxies /api to the backend service on port 3000", () => {
    const text = nginx();

    assert.match(text, /location \/api\/ \{[^}]*proxy_pass http:\/\/backend:3000;/);
    assert.match(text, /proxy_set_header Host \$host;/);
    assert.match(text, /proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;/);
  });

  it("caches fingerprinted assets but never index.html", () => {
    const text = nginx();

    assert.match(text, /location \/assets\/ \{[^}]*immutable/);
    assert.match(text, /location = \/index\.html \{[^}]*no-cache/);
  });

  it("keeps secrets and build output out of the build context", () => {
    const ignored = read("frontend/.dockerignore").split("\n");

    for (const entry of ["node_modules", ".env", ".env.*", "dist", ".git"]) {
      assert.ok(ignored.includes(entry), `.dockerignore lists ${entry}`);
    }
  });

  it("does not hide from the build any file the Dockerfile copies", () => {
    const ignored = read("frontend/.dockerignore").split("\n");

    assert.ok(!ignored.includes("nginx.conf"), "nginx.conf is needed by COPY");
    assert.ok(!ignored.includes("package-lock.json"), "npm ci needs the lockfile");
  });
});
