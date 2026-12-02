// Syntax parity with kiln-manage's manifest.rs and semver.rs (dev32/rel3210).
export function trimKiln(text: string): string {
  // Rust str::trim uses Unicode White_Space, not JS trim's BOM-inclusive set.
  // Scan only the edges; an unanchored trailing-whitespace regex backtracks quadratically.
  const whitespace = /\p{White_Space}/u;
  let start = 0;
  let end = text.length;
  while (start < end && whitespace.test(text[start])) start++;
  while (end > start && whitespace.test(text[end - 1])) end--;
  return text.slice(start, end);
}
export const hasControl = (text: string) => /[\u0000-\u001f\u007f-\u009f]/.test(text);

export function safeIdError(id: string): string | undefined {
  if (/[. ]$/.test(id)) return 'Change the Mod ID so it does not end in a dot or a space.';
  if (hasControl(id)) return 'Remove control characters from the Mod ID.';
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(id)) {
    return 'Choose a different Mod ID. Windows reserves names such as CON, AUX, COM1 and LPT1, even with an extension.';
  }
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(id)) return 'Use 1–64 lowercase letters, digits, dots, underscores or hyphens for the Mod ID, starting with a letter or digit.';
}

function partialVersion(text: string): { count: number; wildcard: boolean } | undefined {
  let value = trimKiln(text).replace(/^[vV]/, '');
  const plus = value.indexOf('+');
  if (plus >= 0) {
    if (!value.slice(plus + 1).split('.').every(part => /^[0-9A-Za-z-]+$/.test(part))) return;
    value = value.slice(0, plus);
  }
  const dash = value.indexOf('-');
  const pre = dash < 0 ? [] : value.slice(dash + 1).split('.');
  if (!pre.every(part => /^[0-9A-Za-z-]+$/.test(part) && !/^0[0-9]+$/.test(part))) return;
  if (dash >= 0) value = value.slice(0, dash);
  const parts = value.split('.');
  if (parts.length > 3) return;
  let count = 0;
  let wildcard = false;
  for (const part of parts) {
    if (/^(x|X|\*)$/.test(part)) wildcard = true;
    else {
      if (wildcard || !/^(0|[1-9][0-9]*)$/.test(part) || Number(part) > 2_147_483_647) return;
      count++;
    }
  }
  if (wildcard && pre.length) return;
  return { count, wildcard };
}

const isVersion = (text: string) => {
  const partial = partialVersion(text);
  return !!partial && partial.count > 0 && !partial.wildcard;
};

export function versionError(version: string): string | undefined {
  if (version !== trimKiln(version)) return 'Remove spaces or line breaks before and after the version.';
  if (!isVersion(version)) return 'Use a version such as 1.0.0, with release numbers no greater than 2,147,483,647 and no leading zeros.';
}

// Validate range syntax only; choosing a compatible API is the launcher's job.
export function validApiVersion(text: string): boolean {
  const value = trimKiln(text);
  if (!value || value === '*') return true;
  return value.split('||').every(alternative => {
    const part = trimKiln(alternative);
    if (!part) return false;
    if (/^[[(]/.test(part)) {
      let rest = part;
      while (rest) {
        const match = rest.match(/^([[(])([^\])]*)([\])])/);
        if (!match) return false;
        const [, open, body, close] = match;
        const comma = body.indexOf(',');
        if (comma < 0) {
          if (open !== '[' || close !== ']' || !isVersion(body)) return false;
        } else if (![body.slice(0, comma), body.slice(comma + 1)].every(bound => !trimKiln(bound) || isVersion(bound))) return false;
        rest = rest.slice(match[0].length).replace(/^[,\p{White_Space}]+/u, '');
      }
      return true;
    }
    const tokens = part.replace(/,/g, ' ').split(' ').filter(Boolean);
    for (let i = 0; i < tokens.length - 1; i++) {
      if (/^(>=|<=|>|<|=|\^|~)$/.test(tokens[i])) tokens.splice(i, 2, tokens[i] + tokens[i + 1]);
    }
    for (let i = 0; i < tokens.length; i++) {
      if (i + 2 < tokens.length && tokens[i + 1] === '-') {
        if (!partialVersion(tokens[i]) || !partialVersion(tokens[i + 2])) return false;
        i += 2;
      } else if (!partialVersion(tokens[i].replace(/^(>=|<=|>|<|=|\^|~>?)/, ''))) return false;
    }
    return true;
  });
}
