import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";

import { mockReducedMotion } from "./match-media";

// Animations are instant by default so tests never wait on them.
beforeEach(() => mockReducedMotion(true));
