const PRODUCT_NAMES = [
  "GTG Freight",
  "SuggestIdea",
  "GarnerEdge",
  "MonitorUSA",
  "NexSuite",
  "NexCRM",
  "NexDial",
  "NexHR",
  "NexSign",
  "NexDraft",
  "iamzachgarner",
] as const;

const PROTECTED_PATTERN =
  /(?:https?:\/\/[^\s"'<>]+|www\.[^\s"'<>]+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|mailto:[^\s"'<>]+)/gi;

function protectSegments(input: string): { text: string; slots: string[] } {
  const slots: string[] = [];
  const text = input.replace(PROTECTED_PATTERN, match => {
    const token = `@@BRANDSLOT${slots.length}@@`;
    slots.push(match);
    return token;
  });
  return { text, slots };
}

function restoreSegments(input: string, slots: string[]): string {
  return input.replace(
    /@@BRANDSLOT(\d+)@@/g,
    (_, index) => slots[Number(index)] ?? "",
  );
}

function markProductNames(input: string): string {
  let output = input;
  for (const name of PRODUCT_NAMES) {
    const pattern = new RegExp(
      `${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!™)(?!\\.com\\b)`,
      "g",
    );
    output = output.replace(pattern, `${name}™`);
  }
  return output;
}

/** Add ™ to software product names in visible text. Leaves URLs, domains, and emails unchanged. */
export function brandText(value: string | null | undefined): string {
  if (!value) return "";
  const { text, slots } = protectSegments(value);
  return restoreSegments(markProductNames(text), slots);
}

/** Brand text nodes in HTML without rewriting href/src/email attributes. */
export function brandHtml(html: string | null | undefined): string {
  if (!html) return "";
  return html.replace(
    /(<[^>]+>)|([^<]+)/g,
    (_full, tag: string | undefined, text: string | undefined) => {
      if (tag) return tag;
      return brandText(text ?? "");
    },
  );
}
