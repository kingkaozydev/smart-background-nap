import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dragPath = path.join(root, "src", "frontend", "src", "app", "useWindowDrag.ts");
const topbarPath = path.join(root, "src", "frontend", "src", "app", "Topbar.module.css");
const launcherPath = path.join(root, "src", "SmartBackgroundNap.cs");
const errors = [];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

const drag = fs.readFileSync(dragPath, "utf8");
const topbar = fs.readFileSync(topbarPath, "utf8");
const launcher = fs.readFileSync(launcherPath, "utf8");

assert(drag.includes("const DRAG_THRESHOLD = 4;"), "topbar drag requires a movement threshold");
assert(drag.includes("if (distance < DRAG_THRESHOLD) return;"), "topbar drag must ignore a simple press");
assert(drag.includes('action: "dragStart",\n          clientX: session.startScreenX'), "native drag must begin only after threshold movement");
assert(!/onPointerDown[\s\S]{0,900}send\(\{\s*action:\s*"dragStart"/.test(drag), "a topbar click must not start or restore a window drag");
assert(drag.includes("setPointerCapture(event.pointerId)"), "topbar drag must retain its pointer while movement leaves the header");
assert(drag.includes("releasePointerCapture(session.pointerId)"), "topbar drag must release captured input when it ends");
assert(!/touch-action:\s*none/i.test(topbar), "topbar controls must not be disabled by a blanket touch-action rule");
assert(/touch-action:\s*manipulation/i.test(topbar), "topbar must preserve direct control interaction");
assert(!launcher.includes("CreateDragOverlay()"), "native drag overlay must not sit over language or appearance controls");
assert(launcher.includes("return new IntPtr(HtClient);"), "native non-resize hit testing must stay client-owned");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log("topbar input guard ok");
