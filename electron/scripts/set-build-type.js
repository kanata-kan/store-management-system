/**
 * Pre-build Script: Set Build Type
 * Writes the BUILD_TYPE to a file before building
 * This ensures the packaged app knows which build it is
 */

const fs = require("fs");
const path = require("path");

const buildType = process.env.BUILD_TYPE || "PRODUCTION";

const content = `// AUTO-GENERATED - DO NOT EDIT
// This file is generated during build process
module.exports = '${buildType}';
`;

const outputPath = path.join(__dirname, "..", "build-type.js");
fs.writeFileSync(outputPath, content, "utf8");

console.log(`✅ Build type set to: ${buildType}`);
