import { useState, type ReactNode } from 'react';
import clsx from 'clsx';
import useBaseUrl from '@docusaurus/useBaseUrl';
import CodeBlock from '@theme/CodeBlock';
import { Badge, Button, FeatureCard, Icon } from '../ds';
import Stats from './Stats';
import styles from './home.module.css';

const DISCORD = 'https://bedrock-core.drav.dev/discord';
const GITHUB = 'https://github.com/bedrock-core/';

const TRUST = [
  { icon: 'shield-check', label: 'Type-safe by design' },
  { icon: 'package', label: 'Built for Vanilla Bedrock' },
  // { icon: 'store', label: 'Marketplace ready' },
];

export function Hero(): ReactNode {
  const wordmark = useBaseUrl('img/logo/title.png');
  return (
    <header className={styles.hero}>
      <div className={styles.heroInner}>
        <img src={wordmark} alt="@bedrock-core" className={styles.wordmark} />
        <div className={styles.badges}>
          <Stats />
        </div>
        <h1 className={styles.headline}>Addons Better Connected</h1>
        <p className={styles.lede}>
          Addons run in isolated realms. <code>@bedrock-core</code> lets yours find each other, work together, and draw custom UI the whole world can use.
        </p>
        <div className={styles.actions}>
          <Button size="lg" iconRight="arrow-right" href="/docs/introduction">
            Get started
          </Button>
          <Button size="lg" variant="secondary" iconLeft="github" href={GITHUB}>
            GitHub
          </Button>
          <Button size="lg" variant="outline" iconLeft="discord" href={DISCORD}>
            Discord
          </Button>
        </div>
        <div className={styles.command}>
          <CodeBlock language="bash">npx @bedrock-core/cli</CodeBlock>
        </div>
        <ul className={styles.trust}>
          {TRUST.map((item) => (
            <li key={item.label} className={styles.trustItem}>
              <Icon name={item.icon} size="sm" color="var(--accent-alt)" />
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}

export function SectionHead({ eyebrow, title, sub, wide = false }: { eyebrow: string; title: string; sub?: string; wide?: boolean }): ReactNode {
  return (
    <div className={clsx(styles.head, wide && styles.headWide)}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2 className={styles.title}>{title}</h2>
      {sub ? <p className={styles.sub}>{sub}</p> : null}
    </div>
  );
}

const FEATURES = [
  { icon: 'radio', title: 'Runtime discovery', accent: '--cat-framework', body: 'Register once. Every other bedrock-core addon in the world sees you, and you see them, the moment they load.' },
  { icon: 'arrow-left-right', title: 'Typed addon APIs', accent: '--cat-framework', body: 'Import async functions and observable values from addon packages while their implementation runs in the owning addon.' },
  { icon: 'database', title: 'Shared state', accent: '--cat-framework', body: 'A declared shape every realm mirrors locally as a typed tree. Reads are synchronous, writes broadcast a delta.' },
  { icon: 'layout-panel-left', title: 'JSX screens', accent: '--cat-ui', body: 'React-like components for forms and containers. Screens compile ahead of time; only state moves at runtime.' },
  { icon: 'sliders-horizontal', title: 'Config, guides and translations', accent: '--cat-data', body: 'Declare a settings schema, ship an MDX guide and a typed translation bundle; the shared UI renders all three for every addon in the world.' },
  { icon: 'terminal', title: 'One build chain', accent: '--cat-tooling', body: 'Builder compiles guides, localization and screens and bundles scripts. BDS runner executes GameTests on a dedicated server.' },
];

export function Features(): ReactNode {
  return (
    <div className={styles.sunken}>
      <section className={styles.wrap}>
        <SectionHead
          eyebrow="What you get"
          title="Cross-realm plumbing, already solved."
          sub="Six pieces that turn a pile of unrelated behavior packs into one coordinated world."
        />
        <div className={styles.features}>
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} icon={f.icon} title={f.title} accent={`var(${f.accent})`}>
              {f.body}
            </FeatureCard>
          ))}
        </div>
      </section>
    </div>
  );
}

const TOUR = [
  {
    id: 'register',
    label: 'Register',
    step: 'The economy addon declares itself',
    caption: 'Economy exports this module and its manifest through package.json. registerModule publishes the checked API from its owning behavior pack.',
    language: 'ts',
    code: `import { core, registerModule } from '@bedrock-core/server';
import manifest from '../manifest.json';

const balances = new Map<string, number>();

export const API = {
  async getBalance(playerId: string): Promise<number> {
    return balances.get(playerId) ?? 100;
  },
};

core.register({ manifest, economy: registerModule(API) });`,
  },
  {
    id: 'call',
    label: 'Call',
    step: 'The shop addon imports its API',
    caption: 'Shop declares Economy as a manifest module dependency and imports its functions normally. The runtime owns routing, availability and errors.',
    language: 'tsx',
    code: `import { core } from '@bedrock-core/server';
import { API } from '@studio/economy';
import { render } from '@bedrock-core/ui';
import type { Player } from '@minecraft/server';
import Shop from '../ui/shop.screen';
import manifest from '../manifest.json';

core.register({ manifest });

async function showBalance(player: Player): Promise<void> {
  const balance = await API.getBalance(player.id);

  render(<Shop balance={balance} />, player);
}`,
  },
  {
    id: 'screen',
    label: 'Screen',
    step: 'A screen shows the result',
    caption: 'Save the screen as packs/BP/ui/shop.screen.tsx. Builder compiles its layout; the runtime supplies the balance for each player.',
    language: 'tsx',
    code: `import { Screen, Text, type JSX } from '@bedrock-core/ui';
import { Card } from '@bedrock-core/ore-styled';

export default function Shop({ balance = 0 }: { balance?: number }): JSX.Element {
  return (
    <Screen>
      <Card>
        <Text maxLength={32}>{\`Balance: \${balance}\`}</Text>
      </Card>
    </Screen>
  );
}`,
  },
];

export function CodeTour(): ReactNode {
  const [active, setActive] = useState(TOUR[0].id);
  const current = TOUR.find((t) => t.id === active) ?? TOUR[0];
  return (
    <section className={styles.wrap}>
      <div className={styles.tour}>
        <div>
          <SectionHead eyebrow="In practice" title="Two addons, one typed API." sub="Export an API from one addon, import it in another, and show the result in a compiled screen." />
          <ol className={styles.steps}>
            {TOUR.map((t, i) => (
              <li key={t.id} className={clsx(styles.step, t.id === active && styles.stepOn)}>
                <span className={styles.stepNo}>0{i + 1}</span>
                <button type="button" className={styles.stepButton} onClick={() => setActive(t.id)}>
                  {t.step}
                </button>
              </li>
            ))}
          </ol>
          <Button variant="accentSoft" iconRight="arrow-right" href="/docs/server/installation#import-an-addon-api">
            Read the walkthrough
          </Button>
        </div>
        <div>
          <div className={styles.tabs}>
            {TOUR.map((t) => (
              <button
                key={t.id}
                type="button"
                className={clsx(styles.tab, t.id === active && styles.tabOn)}
                onClick={() => setActive(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className={styles.caption}>{current.caption}</p>
          <div className={styles.panes}>
            {TOUR.map((t) => (
              <div key={t.id} className={styles.pane} hidden={t.id !== active}>
                <CodeBlock language={t.language} showLineNumbers>
                  {t.code}
                </CodeBlock>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Cta(): ReactNode {
  return (
    <div className={styles.cta}>
      <section className={styles.wrap}>
        <h2 className={styles.ctaTitle}>Start with one package.</h2>
        <p className={styles.ctaSub}>Pin an exact version, and read the changelog before you upgrade.</p>
        <div className={styles.actions}>
          <Button size="lg" iconRight="arrow-right" href="/docs/introduction">
            Read the docs
          </Button>
          <Button size="lg" variant="secondary" iconLeft="discord" href={DISCORD}>
            Join Discord
          </Button>
        </div>
      </section>
    </div>
  );
}
