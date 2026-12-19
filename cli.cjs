'use strict';
const fs = require('node:fs');
const checks = require('./checks.js');

function read(path, r) {
  if (!path) return null;
  const stat = fs.statSync(path);
  if (!stat.isFile()) throw Error('Choose a regular file.');
  const bytes = stat.size <= r.mb * 1e6 ? fs.readFileSync(path) : null;
  return {name:require('node:path').basename(path), size:stat.size, bytes};
}

try {
  const [report, screenshot, config, ...extra] = process.argv.slice(2);
  if (extra.length || !report) throw Error('Usage: node cli.cjs report.md [image.png|-] [rules.json]');
  const rules = checks.rules(config ? JSON.parse(fs.readFileSync(config,'utf8')) : {});
  const results = {report: checks.inspect('report', read(report, rules), rules)};
  if (rules.image) results.image = checks.inspect('image', read(screenshot === '-' ? null : screenshot, rules),rules);
  const passed = Object.values(results).every(result => !result.issues.length);
  console.log(JSON.stringify({passed, results},null,2));
  process.exitCode = passed ? 0 : 1;
} catch (error) {
  console.error(error.code || error.message);
  process.exitCode = 2;
}
