import { type FC, useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DsStories from '../../../components/FilterCascade/FilterCascade.stories';
import { VStack } from '../../../components/Stack';
import {
  createFilterCascadeCollection,
  FilterCascade,
  FilterCascadeCheckboxItem,
  FilterCascadeClear,
  FilterCascadeContent,
  type FilterCascadeEntry,
  FilterCascadeGroupLabel,
  FilterCascadeItems,
  type FilterCascadeLevelData,
  FilterCascadeLevels,
  FilterCascadeParentItem,
  FilterCascadeSearch,
  FilterCascadeSection,
  FilterCascadeTrigger,
  type FilterCascadeValueChangeDetails,
} from './index';

const DESCRIPTION = [
  'The lab FilterCascade (behaviors `select`, nested levels, `valueMode: path`) above, the DS `FilterCascade` story below, with the same content. Same exports, props, parts, `data-slot`s, test ids and classes as DS: the 36px pill whose trigger reads the path («Scope ● a › ● b», the tooltip carries it whole) and the ✕, one 320px panel per open level lined up with its opener, the search pinned above the levels and the sections below them.',
  'The search (`searchIn: all`) lists every match in the loaded levels as one level of `treeitem`s, each a leaf with its trail as the description, as DS. Kernel keys are whole value paths, so a value may repeat across the tree (`api` under every deployment).',
  'DS bugs not copied: the closed trigger takes the flat trigger’s keys (R8); Space acts as Enter in levels (R9); Enter on a search result picks its full path, as a click does (R10); `aria-level` counts from 1 and leaves get no `aria-expanded` (R26); the exit animation plays; Tab stays in the popup; «Deployment level» stays above a loading or failed level’s skeleton and Retry (R44); `aria-busy` is on the level’s `role=group` (R45); a click onto a fresh branch loads it once; Retry keeps the focus in the popup and is `type=button` (E2); Enter after ArrowRight on a failed branch picks the parent row on screen (E4).',
  'API differences: `onValueChange` details add `reason`, `event` and `source`; `onOpenChange(open, details)` adds the Select’s details.',
].join(' ');

const meta = {
  title: 'Behaviors/Components/FilterCascade',
  component: FilterCascade,
  subcomponents: {
    FilterCascadeTrigger,
    FilterCascadeClear,
    FilterCascadeContent,
    FilterCascadeSearch,
    FilterCascadeLevels,
    FilterCascadeItems,
    FilterCascadeParentItem,
    FilterCascadeGroupLabel,
    FilterCascadeSection,
    FilterCascadeCheckboxItem,
  },
  parameters: {
    layout: 'padded',
    docs: { description: { component: DESCRIPTION } },
  },
} satisfies Meta<typeof FilterCascade>;

export default meta;

type Story = StoryFn<typeof meta>;

const Ds = DsStories as unknown as Record<Exclude<keyof typeof DsStories, 'default'>, FC>;
const caption = 'text-xs text-text-secondary mb-8';

// The DS story data, verbatim.
type Kind = 'organization' | 'deployment' | 'application';

interface Scope {
  kind: Kind;
  uid: string;
  name: string;
  policies?: number;
}

const DOT: Record<Kind, string> = {
  organization: 'bg-badge-violet-strong',
  deployment: 'bg-badge-sky-strong',
  application: 'bg-badge-teal-strong',
};
const dot = (kind: Kind) => (
  <span aria-hidden className={`inline-block size-6 shrink-0 rounded-full ${DOT[kind]}`} />
);

const policies = (count?: number) =>
  count === undefined
    ? undefined
    : count === 0
      ? 'No policies'
      : `${count} ${count === 1 ? 'policy' : 'policies'}`;

const organizationOnly: Scope = { kind: 'organization', uid: 'org', name: 'Organization only' };

const deploymentNames = [
  'Production US',
  'Production EU',
  'Staging US',
  'Staging EU',
  'Sandbox',
  'QA',
  'Load test',
  'Canary',
];
const deployments: Scope[] = deploymentNames.map((name, index) => ({
  kind: 'deployment',
  uid: name.toLowerCase().replace(/ /g, '-'),
  name,
  policies: index % 3 === 0 ? index + 2 : 0,
}));

// DS's: the same application values under every deployment (R27 holds through path keys).
const applicationsOf = (deployment: Scope): Scope[] =>
  ['api', 'checkout', 'mobile-gateway'].map((name, index) => ({
    kind: 'application',
    uid: `${deployment.uid}-${name}`,
    name,
    policies: index === 0 ? 2 : 0,
  }));

/** The applications arrive a moment after a deployment is first opened. */
const loadApplications = (deployment: Scope) =>
  new Promise<Scope[]>(resolve => setTimeout(() => resolve(applicationsOf(deployment)), 400));
const failToLoad = (): Promise<Scope[]> => Promise.reject(new Error('Unavailable'));

const scopeAccessors = {
  getValue: (scope: Scope) => scope.uid,
  getLabel: (scope: Scope) => scope.name,
  hasChildren: (scope: Scope) => scope.kind === 'deployment',
  getIcon: (scope: Scope) => dot(scope.kind),
  getDescription: (scope: Scope) => policies(scope.policies),
};

const scopes = createFilterCascadeCollection<Scope>(
  [organizationOnly, ...deployments],
  scopeAccessors,
);

const regions = createFilterCascadeCollection([
  {
    value: 'eu',
    label: 'Europe',
    children: [
      { value: 'fra', label: 'Frankfurt' },
      { value: 'ams', label: 'Amsterdam' },
    ],
  },
  {
    value: 'us',
    label: 'United States',
    children: [
      { value: 'iad', label: 'North Virginia' },
      { value: 'sfo', label: 'San Francisco' },
    ],
  },
  { value: 'sg', label: 'Singapore' },
]);

const longCollection = createFilterCascadeCollection<Scope>(
  [{ kind: 'deployment', uid: 'eu1', name: 'production-eu-central-1-cluster' }],
  scopeAccessors,
);
const loadCheckout = async (): Promise<Scope[]> => [
  { kind: 'application', uid: 'checkout', name: 'checkout-api' },
];

// The Scope menu's layout (DS `ScopeMenu`): «Organization only» set apart on top, then
// «Deployments»; each next level its parent row, «Applications», then the applications.
const isOrganization = (item: FilterCascadeEntry) => item.node.value === organizationOnly.uid;
const isNotOrganization = (item: FilterCascadeEntry) => !isOrganization(item);
const renderScopeLevel = (level: FilterCascadeLevelData) =>
  level.depth === 0 ? (
    <>
      <FilterCascadeItems filter={isOrganization} />
      <FilterCascadeGroupLabel>Deployments</FilterCascadeGroupLabel>
      <FilterCascadeItems filter={isNotOrganization} />
    </>
  ) : (
    <>
      <FilterCascadeParentItem />
      <FilterCascadeGroupLabel>Applications</FilterCascadeGroupLabel>
      <FilterCascadeItems />
    </>
  );

/** The minimal form: plain items, every level rendered by `FilterCascadeContent`. */
export const Default: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={caption}>Lab</p>
      <FilterCascade label='Region' collection={regions} data-testid='filter-cascade'>
        <FilterCascadeTrigger />
        <FilterCascadeContent />
      </FilterCascade>
    </div>
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <Ds.Default />
    </div>
  </VStack>
);

/** The Scope filter of Flow management: lazy applications, «Deployment level», search, toggle. */
export const ScopeFilter: Story = () => {
  const [value, setValue] = useState<string[]>([]);
  const [showOrganization, setShowOrganization] = useState(true);
  const handleValueChange = (details: FilterCascadeValueChangeDetails<Scope>) =>
    setValue(details.value);
  return (
    <VStack gap={32}>
      <div data-testid='lab'>
        <p className={caption}>Lab</p>
        <div className='flex flex-col gap-12'>
          <FilterCascade
            label='Scope'
            collection={scopes}
            loadChildren={loadApplications}
            parentLabel='Deployment level'
            value={value}
            onValueChange={handleValueChange}
            data-testid='filter-cascade-scope'
          >
            <FilterCascadeTrigger>
              <FilterCascadeClear data-analytics-id='SCOPE_CLEAR' />
            </FilterCascadeTrigger>
            <FilterCascadeContent>
              <FilterCascadeSearch placeholder='Search' />
              <FilterCascadeLevels>{renderScopeLevel}</FilterCascadeLevels>
              <FilterCascadeSection>
                <FilterCascadeCheckboxItem
                  icon={dot('organization')}
                  checked={showOrganization}
                  onCheckedChange={setShowOrganization}
                >
                  Show organization policies
                </FilterCascadeCheckboxItem>
              </FilterCascadeSection>
            </FilterCascadeContent>
          </FilterCascade>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(value)}</code>
        </div>
      </div>
      <div data-testid='ds'>
        <p className={caption}>DS</p>
        <Ds.ScopeFilter />
      </div>
    </VStack>
  );
};

/** A picked application: the trigger reads the path; only the deployment segment truncates. */
export const Picked: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={caption}>Lab</p>
      <FilterCascade
        label='Scope'
        collection={longCollection}
        loadChildren={loadCheckout}
        defaultValue={['eu1', 'checkout']}
        data-testid='filter-cascade-picked'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent />
      </FilterCascade>
    </div>
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <Ds.Picked />
    </div>
  </VStack>
);

/** The deployment itself, picked through «Deployment level». */
export const ParentPicked: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={caption}>Lab</p>
      <FilterCascade
        label='Scope'
        collection={scopes}
        loadChildren={loadApplications}
        parentLabel='Deployment level'
        defaultValue={['staging-us']}
        data-testid='filter-cascade-parent'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent>
          <FilterCascadeSearch placeholder='Search' />
          <FilterCascadeLevels>{renderScopeLevel}</FilterCascadeLevels>
        </FilterCascadeContent>
      </FilterCascade>
    </div>
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <Ds.ParentPicked />
    </div>
  </VStack>
);

/** A level that fails to load offers a retry, under its parent row. */
export const LoadError: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={caption}>Lab</p>
      <FilterCascade
        label='Scope'
        collection={scopes}
        loadChildren={failToLoad}
        parentLabel='Deployment level'
        data-testid='filter-cascade-error'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent>
          <FilterCascadeSearch placeholder='Search' />
          <FilterCascadeLevels>{renderScopeLevel}</FilterCascadeLevels>
        </FilterCascadeContent>
      </FilterCascade>
    </div>
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <Ds.LoadError />
    </div>
  </VStack>
);

export const Disabled: Story = () => (
  <VStack gap={32}>
    <div data-testid='lab'>
      <p className={caption}>Lab</p>
      <FilterCascade
        label='Region'
        collection={regions}
        defaultValue={['eu', 'fra']}
        disabled
        data-testid='filter-cascade-disabled'
      >
        <FilterCascadeTrigger />
        <FilterCascadeContent />
      </FilterCascade>
    </div>
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <Ds.Disabled />
    </div>
  </VStack>
);
