/**
 * Live Ground-Truth Parser for README.md and desktop-tuning.md
 * Converts the repository's nested Markdown bullet tree into a structured
 * hardware inventory while preserving every item and any future additions.
 */

/**
 * Strip inline markdown links like `[label](href)` and return { text, links }.
 */
export function extractLinks(raw) {
  const links = [];
  const text = raw
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      links.push({ label: label.trim(), href: href.trim() });
      return label.trim();
    })
    .replace(/\s*\(([^()]*)\)\s*$/g, (full, inner) => {
      // If the parenthetical was purely a link we just extracted, remove the empty parens
      if (links.some((l) => l.label === inner.trim())) {
        return '';
      }
      return full;
    })
    .trim();
  return { text, links };
}

/**
 * Parse a nested Markdown bullet list into a recursive tree of nodes.
 * Handles `- item`, `* item`, and parenthesized optional items like `(-  SSD 2: ...)`.
 */
export function parseMarkdownTree(markdown) {
  const lines = markdown.split(/\r?\n/);
  const root = { label: 'root', key: null, value: '', notes: [], children: [], links: [], optional: false, indent: -1 };
  const stack = [root];

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;

    // Match normal bullets (`- `, `* `) or parenthesized optional bullets (`(-  ... )`)
    const optionalMatch = rawLine.match(/^(\s*)\(\s*[-*]\s+(.*?)\s*\)\s*$/);
    const normalMatch = rawLine.match(/^(\s*)[-*]\s+(.*)$/);
    const match = optionalMatch || normalMatch;
    if (!match) continue;

    const indent = match[1].replace(/\t/g, '    ').length;
    const isOptional = Boolean(optionalMatch);
    const contentRaw = match[2].trim();
    const { text, links } = extractLinks(contentRaw);

    // Split on first colon that looks like a Key: Value pair (avoid splitting model names like "Zero: 2")
    let key = null;
    let value = text;
    const colonIdx = text.indexOf(':');
    if (colonIdx > 0) {
      const candidateKey = text.slice(0, colonIdx).trim();
      const candidateVal = text.slice(colonIdx + 1).trim();
      // Heuristic: key is short and doesn't contain brand/model digits like "7HZ x Crinacle Zero"
      const looksLikeKey =
        candidateKey.length <= 28 &&
        !/\b(7HZ|Crinacle|Zero)\b/i.test(candidateKey);
      if (looksLikeKey) {
        key = candidateKey;
        value = candidateVal;
      }
    }

    const node = {
      raw: contentRaw,
      label: key || text,
      key,
      value,
      notes: [],
      children: [],
      links,
      optional: isOptional,
      indent,
    };

    while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }

  return root.children;
}

/**
 * Normalize a key string for resilient matching (tolerates typos like "Peripherials", "Keyaboard").
 */
function norm(str) {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Find a child node matching any of the given normalized aliases.
 */
function findNode(nodes, aliases) {
  const aliasSet = aliases.map(norm);
  return nodes.find((n) => {
    const k = norm(n.key || n.label);
    return aliasSet.some((a) => k === a || k.startsWith(a));
  });
}

/**
 * Collect leaf detail strings from a component node's children.
 */
function collectDetails(node) {
  if (!node || !node.children.length) return [];
  return node.children.map((c) => {
    const prefix = c.key ? `${c.key}: ` : '';
    const text = c.value ? `${prefix}${c.value}` : c.label;
    return { text, optional: c.optional };
  });
}

/**
 * Transform the parsed README tree into domain-oriented sections for the website
 * while keeping unmapped/future entries in `extraDesktop` and `otherDevices`.
 */
export function buildHardwareModel(markdown) {
  const tree = parseMarkdownTree(markdown);

  const desktopNode = findNode(tree, ['desktop', 'pc', 'workstation']);
  const peripheralsNode = findNode(tree, ['peripherials', 'peripherals', 'desksetup']);
  const softwareNode = findNode(tree, ['software', 'os', 'system']);

  const consumedTopLevel = new Set();
  if (desktopNode) consumedTopLevel.add(desktopNode);
  if (peripheralsNode) consumedTopLevel.add(peripheralsNode);
  if (softwareNode) consumedTopLevel.add(softwareNode);

  // Desktop internal components
  const desktopChildren = desktopNode ? desktopNode.children : [];
  const consumedDesktop = new Set();

  const pickDesktop = (aliases, fallbackTitle) => {
    const node = findNode(desktopChildren, aliases);
    if (node) consumedDesktop.add(node);
    if (!node) return null;
    return {
      id: norm(fallbackTitle),
      category: node.key || fallbackTitle,
      name: node.value || node.label,
      details: collectDetails(node),
      children: node.children,
      optional: node.optional,
    };
  };

  const audioNode = findNode(desktopChildren, ['audio', 'sound']);
  if (audioNode) consumedDesktop.add(audioNode);

  const desktop = {
    title: desktopNode ? desktopNode.label : 'Desktop',
    tuningLink: desktopNode?.links?.[0]?.href || 'desktop-tuning.md',
    case: pickDesktop(['case', 'chassis'], 'Case'),
    mainboard: pickDesktop(['mainboard', 'motherboard', 'mobo'], 'Mainboard'),
    cooler: pickDesktop(['cooler', 'cpucooler', 'cooling'], 'Cooler'),
    cpu: pickDesktop(['cpu', 'processor'], 'CPU'),
    ram: pickDesktop(['ram', 'memory'], 'RAM'),
    gpu: pickDesktop(['graphicscard', 'gpu', 'videocard'], 'Graphics Card'),
    storage: pickDesktop(['storage', 'ssd', 'drives'], 'Storage'),
    psu: pickDesktop(['powersupply', 'psu'], 'Power Supply'),
    extra: desktopChildren
      .filter((n) => !consumedDesktop.has(n))
      .map((n) => ({
        category: n.key || n.label,
        name: n.value || n.label,
        details: collectDetails(n),
        children: n.children,
      })),
  };

  // Peripherals
  const peripherals = (peripheralsNode ? peripheralsNode.children : []).map((n) => {
    const k = norm(n.key || n.label);
    let displayCategory = n.key || n.label;
    if (k.startsWith('keyab') || k.startsWith('keyb')) displayCategory = 'Keyboard';
    return {
      category: displayCategory,
      name: n.value || '',
      details: collectDetails(n),
      empty: !n.value && n.children.length === 0,
    };
  });

  // Audio chain (Interfaces, Speaker, Headphones -> Wired/Wireless, plus any future sub-groups)
  const audioGroups = [];
  if (audioNode) {
    for (const child of audioNode.children) {
      if (child.value && child.children.length === 0) {
        audioGroups.push({
          group: child.key || child.label,
          items: [{ name: child.value, subGroup: null, optional: child.optional }],
        });
      } else {
        const items = [];
        for (const sub of child.children) {
          if (sub.children.length > 0 && !sub.value) {
            for (const leaf of sub.children) {
              items.push({
                name: leaf.value || leaf.label,
                subGroup: sub.key || sub.label,
                optional: leaf.optional,
              });
            }
          } else {
            items.push({
              name: sub.value ? (sub.key ? `${sub.key}: ${sub.value}` : sub.value) : sub.label,
              subGroup: null,
              optional: sub.optional,
            });
          }
        }
        audioGroups.push({
          group: child.key || child.label,
          items,
        });
      }
    }
  }

  // Remaining top-level ecosystem devices (Laptops, Raspberry Pi, Smartphones, SmartWatch, Tablets, eBook, Consoles, Actioncam, Drone, etc.)
  const ecosystem = tree
    .filter((n) => !consumedTopLevel.has(n))
    .map((n) => {
      const k = norm(n.key || n.label);
      let bucket = 'field';
      if (/(laptop|raspberry|pi|console|server|nas|pc|mac)/.test(k)) {
        bucket = 'compute';
      }
      return {
        category: n.key || n.label,
        name: n.value || (n.key ? '' : n.label),
        details: collectDetails(n),
        optional: n.optional,
        bucket,
      };
    });

  // Software section (e.g., OS: CachyOS, Desktop: GNOME)
  const software = (softwareNode ? softwareNode.children : []).map((n) => ({
    category: n.key || n.label,
    name: n.value || (n.key ? '' : n.label),
    details: collectDetails(n),
  }));

  return {
    rawTree: tree,
    desktop,
    peripherals,
    audioGroups,
    ecosystem,
    software,
    counts: countItems(tree),
  };
}

function countItems(nodes) {
  let total = 0;
  for (const n of nodes) {
    if (n.children.length === 0) {
      if (n.value || (!n.key && n.label)) total += 1;
    } else {
      if (n.value) total += 1;
      total += countItems(n.children);
    }
  }
  return total;
}

/**
 * Parse desktop-tuning.md to extract live metadata, RAM benchmark progression,
 * CPU Curve Optimizer comparison, and full-system test results.
 */
export function parseTuningMarkdown(markdown) {
  if (!markdown) return null;

  const metaMatch = markdown.match(/^_(.+)_$/m);
  const metaLine = metaMatch ? metaMatch[1].trim() : '';

  const sections = {};
  let currentSection = 'intro';
  const lines = markdown.split(/\r?\n/);

  for (const line of lines) {
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      currentSection = h2[1].trim();
      sections[currentSection] = [];
    } else {
      if (!sections[currentSection]) sections[currentSection] = [];
      sections[currentSection].push(line);
    }
  }

  // Helper to parse markdown tables inside a section
  const parseTables = (sectionLines = []) => {
    const tables = [];
    let current = null;
    for (const line of sectionLines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        const cells = trimmed
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim());
        if (cells.every((c) => /^[-:]+$/.test(c))) continue;
        if (!current) {
          current = { headers: cells, rows: [] };
          tables.push(current);
        } else {
          current.rows.push(cells);
        }
      } else {
        current = null;
      }
    }
    return tables;
  };

  const findSectionByKeyword = (kw) => {
    const key = Object.keys(sections).find((k) => k.toLowerCase().includes(kw.toLowerCase()));
    return key ? { title: key, tables: parseTables(sections[key]) } : null;
  };

  const cpuSec = findSectionByKeyword('CPU');
  const ramSec = findSectionByKeyword('RAM');
  const gpuSec = findSectionByKeyword('GPU');
  const storageSec = findSectionByKeyword('Storage');
  const testSec = findSectionByKeyword('Full-system test');

  const stripBold = (s) => (s || '').replace(/\*\*/g, '').trim();

  // Extract RAM benchmark table (second table in RAM section)
  const ramBenchTable = ramSec?.tables?.[1] || null;
  const ramBenchmarks = ramBenchTable
    ? ramBenchTable.rows.map((r) => ({
        config: stripBold(r[0]),
        current: r[0].includes('**') || /current/i.test(r[0]),
        latencyNs: parseFloat(stripBold(r[1])) || 0,
        latencyRaw: stripBold(r[1]),
        readRaw: stripBold(r[2]),
        copyRaw: stripBold(r[3]),
        triadRaw: stripBold(r[4]),
      }))
    : [];

  // Extract CPU CO table (second table in CPU section)
  const cpuCoTable = cpuSec?.tables?.[1] || null;
  const cpuTuning = cpuCoTable
    ? cpuCoTable.rows.map((r) => ({
        setting: stripBold(r[0]),
        current: r[0].includes('**') || /current/i.test(r[0]),
        powerW: parseFloat(stripBold(r[1])) || 0,
        powerRaw: stripBold(r[1]),
        tempC: parseFloat(stripBold(r[2])) || 0,
        tempRaw: stripBold(r[2]),
        stability: stripBold(r[3]),
      }))
    : [];

  // Extract key-value specs per section
  const kvMap = (sec) => {
    const map = {};
    for (const row of sec?.tables?.[0]?.rows || []) {
      map[stripBold(row[0])] = stripBold(row[1]);
    }
    return map;
  };

  return {
    metaLine,
    cpuSpecs: kvMap(cpuSec),
    cpuTuning,
    ramSpecs: kvMap(ramSec),
    ramBenchmarks,
    gpuSpecs: kvMap(gpuSec),
    storageLinks: storageSec?.tables?.[0]?.rows?.map((r) => ({
      drive: stripBold(r[0]),
      link: stripBold(r[1]),
    })) || [],
    latestTests: {
      title: testSec?.title || 'Full-system stability',
      rows: (testSec?.tables?.[0]?.rows || []).map((r) => ({
        test: stripBold(r[0]),
        result: stripBold(r[1]),
      })),
    },
  };
}
