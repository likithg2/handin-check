'use strict';

const Checks = (() => {
  const defaults = Object.freeze({
    filename: 'report.md', min: 200, max: 250, mb: 10, image: true, width: 800
  });

  function rules(input = {}) {
    if (!input || Array.isArray(input) || typeof input !== 'object' ||
        Object.keys(input).some(k => !Object.hasOwn(defaults, k))) {
      throw Error('Use only the supported rule fields.');
    }
    const r = { ...defaults, ...input };
    if (typeof r.filename !== 'string' || !/^[a-zA-Z0-9_-][a-zA-Z0-9_. -]{0,72}\.md$/.test(r.filename)
        || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])\./i.test(r.filename)) {
      throw Error('Use a simple filename ending in .md, such as lab-02.md.');
    }
    for (const [key, limit] of Object.entries({min:100000, max:100000, mb:20, width:10000})) {
      if (!Number.isInteger(r[key]) || r[key] < 1 || r[key] > limit)
        throw Error(key + ' must be a whole number from 1 to ' + limit + '.');
    }
    if (r.min > r.max) throw Error('Minimum words cannot exceed maximum words.');
    if (typeof r.image !== 'boolean') throw Error('Image requirement must be true or false.');
    return Object.freeze(r);
  }

  function counts(text) {
    const count = (s,pattern) => {
      let total = 0;
      while (pattern.test(s)) total++;
      return total;
    };
    const raw = count(text,/\S+/gu);
    const body = text.replace(/^[ \t]*(?:#{1,6}|[-+*>]|\d+[.)])[ \t]+/gm,'')
      .replace(/!?\[([^\[\]\n]*)\]\([^()\n]*\)/g,'$1')
      .replace(/https?:\/\/\S+/g,'');
    const words = count(body,/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*(?:['’.-][\p{L}\p{N}\p{M}]+)*/gu);
    return { raw, words };
  }

  function dimensions(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    if (b.length >= 33 && v.getUint32(0) === 0x89504e47 && v.getUint32(4) === 0x0d0a1a0a &&
        v.getUint32(8) === 13 && v.getUint32(12) === 0x49484452) {
      return {format:'png', width:v.getUint32(16), height:v.getUint32(20)};
    }
    if (b[0] !== 255 || b[1] !== 216) return null;
    let p = 2;
    while (p + 4 <= b.length && b[p] === 255) {
      while (b[p] === 255) p++;
      if (p + 3 > b.length) break;
      const tag = b[p++];
      if (tag === 0xda || tag === 0xd9) break;
      const size = v.getUint16(p);
      if (size < 2 || p + size > b.length) break;
      if ([0xc0,0xc1,0xc2].includes(tag) && size >= 8) {
        return {format:'jpeg', width:v.getUint16(p+5), height:v.getUint16(p+3)};
      }
      p += size;
    }
    return null;
  }

  function inspect(kind, file, input = {}) {
    const r = rules(input);
    if (!['report','image'].includes(kind)) throw Error('Unknown file slot.');
    const result = {issues:[], reminders:[]};
    const fail = message => result.issues.push(message);
    if (!file) fail(kind === 'report' ? 'Choose a Markdown report.' : 'Choose a PNG or JPEG.');
    else if (!file.size) fail('This file is empty.');
    else if (file.size > r.mb * 1e6) fail('Reduce the file to ' + r.mb + ' MB or less.');
    else if (!file.bytes || file.bytes.length !== file.size) fail('Read failed. Choose the file again.');
    else if (kind === 'report') {
      if (!/\.md$/i.test(file.name)) fail('Export as Markdown (.md).');
      else if (file.name !== r.filename) {
        fail('Use the filename ' + r.filename + '.');
        result.rename = r.filename;
      }
      let text;
      try {
        text = new TextDecoder('utf-8',{fatal:true}).decode(file.bytes);
        if (text.includes('\0')) throw Error();
      } catch {
        fail('Save the report as UTF-8 text.');
        return result;
      }
      const {words,raw} = counts(text);
      Object.assign(result,{words,raw});
      if (words < r.min) fail('Add at least ' + (r.min-words) + ' more words.');
      if (words > r.max) fail('Cut at least ' + (words-r.max) + ' words.');
      if (words >= r.min && words <= r.max && (raw > r.max || raw < r.min))
        result.reminders.push('The space-based count falls outside the range. Check the counting rules.');
      if (/[^\s@]@[^\s@.]+\.[^\s@]/.test(text))
        result.reminders.push('Possible email address. Check whether it belongs in the report.');
    } else {
      const d = dimensions(file.bytes);
      if (!d || !d.width || !d.height) fail('Could not read a PNG or JPEG header. Export the image again.');
      else {
        Object.assign(result,d);
        if (!(d.format === 'png' ? /\.png$/i : /\.jpe?g$/i).test(file.name))
          fail('Image type and filename disagree. Export as ' + d.format.toUpperCase() + '.');
        if (d.width < r.width) fail('Capture at least ' + r.width + ' pixels across.');
        if (d.width * d.height > 32000000) fail('Use an image under 32 megapixels.');
      }
    }
    return result;
  }
  return { defaults, rules, counts, dimensions, inspect };
})();
if (typeof module !== 'undefined') module.exports = Checks;
