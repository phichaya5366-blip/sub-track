import fs from "fs";

const file = "frontend/routes/_authenticated/admin/subjects.tsx";
let content = fs.readFileSync(file, "utf-8");
const lines = content.split("\n");

const startIdx = lines.findIndex((l) => l.includes("value={`function doPost(e) {"));
const endIdx = lines.findIndex((l, i) => i > startIdx && l.trim() === "`}");

if (startIdx !== -1 && endIdx !== -1) {
  lines.splice(startIdx, endIdx - startIdx + 1, "                value={APPS_SCRIPT_TEMPLATE}");
  fs.writeFileSync(file, lines.join("\n"));
  console.log("Replaced successfully");
} else {
  console.log("Could not find bounds", startIdx, endIdx);
}
