// The docs registry. One entry per section: a folder under docs/, a route,
// a sidebar, and a row in every menu. docusaurus.config.ts creates one
// docs-plugin instance per non-planned section from this list; the navbar,
// the sidebar switcher and the home page read it on the client.
//
// Plain data only — this file is imported from Node and from the browser.

export type CategoryId = 'framework' | 'ui' | 'content' | 'tooling';

/** Release state; deprecated sections remain available for existing projects. */
export type SectionStatus = 'beta' | `${number}.${number}` | `${number}.${number}-rc` | 'planned' | 'deprecated';

export interface Category {
  id: CategoryId;
  label: string;
  /** CSS custom property carrying the category colour, e.g. `--cat-framework`. */
  accent: string;
  text: string;
}

export interface Section {
  /** Folder under docs/, plugin id and route: /docs/<id>. */
  id: string;
  /** Package name as shown in menus, lowercase. */
  label: string;
  /** Published package or repository name. */
  pkg: string;
  category: CategoryId;
  status?: SectionStatus;
  /** One line for menu rows and package cards. */
  description: string;
  /** Lucide icon name. */
  icon: string;
  /** Source repository. */
  repo: string;
}

export const categories: Category[] = [
  { id: 'framework', label: 'Framework', accent: '--cat-framework', text: '--cat-framework-text' },
  { id: 'ui', label: 'UI', accent: '--cat-ui', text: '--cat-ui-text' },
  { id: 'content', label: 'Content', accent: '--cat-data', text: '--cat-data-text' },
  { id: 'tooling', label: 'Tooling', accent: '--cat-tooling', text: '--cat-tooling-text' },
];

const GH = 'https://github.com/bedrock-core';

export const sections: Section[] = [
  {
    id: 'introduction',
    label: 'introduction',
    pkg: '@bedrock-core',
    category: 'framework',
    description: 'Projects, packs and the tools and libraries that connect them.',
    icon: 'book-open',
    repo: `${GH}/docs`,
  },
  // Framework
  {
    id: 'server',
    label: 'server',
    pkg: '@bedrock-core/server',
    category: 'framework',
    status: 'beta',
    description: 'Typed addon API imports, observable state and owned services across addon realms.',
    icon: 'server',
    repo: `${GH}/server`,
  },
  {
    id: 'db',
    label: 'db',
    pkg: '@bedrock-core/db',
    category: 'framework',
    status: 'beta',
    description: 'Persisted documents on dynamic properties.',
    icon: 'database',
    repo: `${GH}/server`,
  },
  {
    id: 'observable',
    label: 'observable',
    pkg: '@bedrock-core/observable',
    category: 'framework',
    status: '1.1',
    description: 'Reactive values, signals, derived state and batching.',
    icon: 'activity',
    repo: `${GH}/server`,
  },
  {
    id: 'sync',
    label: 'sync',
    pkg: '@bedrock-core/sync',
    category: 'framework',
    status: '2.1',
    description: 'Script-event transport, discovery, RPC, events, state and watched snapshots.',
    icon: 'radio',
    repo: `${GH}/server`,
  },

  // UI
  {
    id: 'ui',
    label: 'ui',
    pkg: '@bedrock-core/ui',
    category: 'ui',
    status: 'beta',
    description: 'JSX screens, forms and containers.',
    icon: 'layout-panel-left',
    repo: `${GH}/ui`,
  },
  {
    id: 'ore-styled',
    label: 'ore-styled',
    pkg: '@bedrock-core/ore-styled',
    category: 'ui',
    status: 'beta',
    description: 'Themed components with vanilla Minecraft textures.',
    icon: 'palette',
    repo: `${GH}/ui`,
  },
  {
    id: 'navigation',
    label: 'navigation',
    pkg: '@bedrock-core/navigation',
    category: 'ui',
    status: 'beta',
    description: 'Static stacks, top tabs and cross-addon screen navigation.',
    icon: 'navigation',
    repo: `${GH}/ui`,
  },
  {
    id: 'flexbox',
    label: 'flexbox',
    pkg: '@bedrock-core/flexbox',
    category: 'ui',
    status: '1.0',
    description: 'The layout engine under every screen.',
    icon: 'layout-grid',
    repo: `${GH}/ui`,
  },

  // Content
  {
    id: 'catalog',
    label: 'catalog',
    pkg: '@bedrock-core/catalog',
    category: 'content',
    status: 'beta',
    description: 'Every addon in the world, each with the page it published.',
    icon: 'layout-list',
    repo: `${GH}/apps`,
  },
  {
    id: 'config',
    label: 'config',
    pkg: '@bedrock-core/config',
    category: 'content',
    status: 'beta',
    description: 'Settings in three scopes, and the screens that edit them.',
    icon: 'sliders-horizontal',
    repo: `${GH}/apps`,
  },
  {
    id: 'guides',
    label: 'guides',
    pkg: '@bedrock-core/guides',
    category: 'content',
    status: 'beta',
    description: 'In-game guides authored in MDX.',
    icon: 'book-open',
    repo: `${GH}/apps`,
  },
  {
    id: 'i18n',
    label: 'i18n',
    pkg: '@bedrock-core/i18n',
    category: 'content',
    status: 'beta',
    description: 'Typed keys, interpolation and plurals, resolved per player.',
    icon: 'languages',
    repo: `${GH}/server`,
  },

  // Tooling
  {
    id: 'builder',
    label: 'builder',
    pkg: '@bedrock-core/builder',
    category: 'tooling',
    status: 'beta',
    description: 'Build Bedrock packs with automatic stages and Node plugins.',
    icon: 'hammer',
    repo: `${GH}/builder`,
  },
  {
    id: 'generated',
    label: 'generated',
    pkg: '@bedrock-core',
    status: 'beta',
    category: 'tooling',
    description: 'Native Bedrock JSON document types for TypeScript projects.',
    icon: 'layers',
    repo: `${GH}/builder`,
  },
  {
    id: 'cli',
    label: 'cli',
    pkg: '@bedrock-core/cli',
    category: 'tooling',
    status: 'beta',
    description: 'Scaffold an addon with builder profiles and the runtime stack.',
    icon: 'terminal',
    repo: `${GH}/builder`,
  },
  {
    id: 'bds-runner',
    label: 'bds-runner',
    pkg: '@bedrock-core/bds-runner',
    category: 'tooling',
    status: 'beta',
    description: 'Run GameTests headlessly on a Bedrock Dedicated Server.',
    icon: 'flask-conical',
    repo: `${GH}/bds-runner`,
  },
];

/** Sections that have pages today. */
export const publishedSections = sections.filter((s) => s.status !== 'planned');

export function sectionsOf(category: CategoryId): Section[] {
  return sections.filter((s) => s.category === category);
}
