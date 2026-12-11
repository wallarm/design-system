import { useState } from 'react';
import type { Meta, StoryFn } from 'storybook-react-rsbuild';
import * as DSFilterCascade from '../../../components/FilterCascade';
import { VStack } from '../../../components/Stack';
import * as DS from '../../../index';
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

const dsRegions = DS.createFilterCascadeCollection([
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

/** The minimal form: plain items, every level rendered by `FilterCascadeContent`. */
export const Default: Story = () => (
  <DS.VStack gap={32}>
    <div data-testid='lab'>
      <p className={caption}>Lab</p>
      <FilterCascade label='Region' collection={regions} data-testid='filter-cascade'>
        <FilterCascadeTrigger />
        <FilterCascadeContent />
      </FilterCascade>
    </div>
    {/* DS: Default (from components/FilterCascade/FilterCascade.stories.tsx) */}
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <DS.FilterCascade label='Region' collection={dsRegions} data-testid='filter-cascade'>
        <DSFilterCascade.FilterCascadeTrigger />
        <DSFilterCascade.FilterCascadeContent />
      </DS.FilterCascade>
    </div>
  </DS.VStack>
);

const Dot = ({ kind }: { kind: Kind }) => (
  <span aria-hidden className={`inline-block size-6 shrink-0 rounded-full ${DOT[kind]}`} />
);

const dsScopeAccessors = {
  getValue: (scope: Scope) => scope.uid,
  getLabel: (scope: Scope) => scope.name,
  hasChildren: (scope: Scope) => scope.kind === 'deployment',
  getIcon: (scope: Scope) => <Dot kind={scope.kind} />,
  getDescription: (scope: Scope) => policies(scope.policies),
};

const dsScopes = DS.createFilterCascadeCollection<Scope>(
  [organizationOnly, ...deployments],
  dsScopeAccessors,
);

const ScopeMenu = ({ withToggle = true }: { withToggle?: boolean }) => {
  const [showOrganization, setShowOrganization] = useState(true);
  return (
    <DSFilterCascade.FilterCascadeContent>
      <DSFilterCascade.FilterCascadeSearch placeholder='Search' />
      <DS.FilterCascadeLevels>
        {level =>
          level.depth === 0 ? (
            <>
              <DS.FilterCascadeItems filter={item => item.node.value === organizationOnly.uid} />
              <DS.FilterCascadeGroupLabel>Deployments</DS.FilterCascadeGroupLabel>
              <DS.FilterCascadeItems filter={item => item.node.value !== organizationOnly.uid} />
            </>
          ) : (
            <>
              <DS.FilterCascadeParentItem />
              <DS.FilterCascadeGroupLabel>Applications</DS.FilterCascadeGroupLabel>
              <DS.FilterCascadeItems />
            </>
          )
        }
      </DS.FilterCascadeLevels>
      {withToggle && (
        <DS.FilterCascadeSection>
          <DS.FilterCascadeCheckboxItem
            icon={<Dot kind='organization' />}
            checked={showOrganization}
            onCheckedChange={setShowOrganization}
          >
            Show organization policies
          </DS.FilterCascadeCheckboxItem>
        </DS.FilterCascadeSection>
      )}
    </DSFilterCascade.FilterCascadeContent>
  );
};

/** The Scope filter of Flow management: lazy applications, «Deployment level», search, toggle. */
export const ScopeFilter: Story = () => {
  const [value, setValue] = useState<string[]>([]);
  const [showOrganization, setShowOrganization] = useState(true);
  const handleValueChange = (details: FilterCascadeValueChangeDetails<Scope>) =>
    setValue(details.value);
  // DS: ScopeFilter (from components/FilterCascade/FilterCascade.stories.tsx)
  const [dsValue, setDsValue] = useState<string[]>([]);
  return (
    <DS.VStack gap={32}>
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
        <div className='flex flex-col gap-12'>
          <DS.FilterCascade
            label='Scope'
            collection={dsScopes}
            loadChildren={loadApplications}
            parentLabel='Deployment level'
            value={dsValue}
            onValueChange={details => setDsValue(details.value)}
            data-testid='filter-cascade-scope'
          >
            <DSFilterCascade.FilterCascadeTrigger>
              <DSFilterCascade.FilterCascadeClear data-analytics-id='SCOPE_CLEAR' />
            </DSFilterCascade.FilterCascadeTrigger>
            <ScopeMenu />
          </DS.FilterCascade>
          <code className='text-xs text-text-secondary'>value: {JSON.stringify(dsValue)}</code>
        </div>
      </div>
    </DS.VStack>
  );
};

const dsLongCollection = DS.createFilterCascadeCollection<Scope>(
  [{ kind: 'deployment', uid: 'eu1', name: 'production-eu-central-1-cluster' }],
  dsScopeAccessors,
);

/** A picked application: the trigger reads the path; only the deployment segment truncates. */
export const Picked: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Picked (from components/FilterCascade/FilterCascade.stories.tsx) */}
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <DS.FilterCascade
        label='Scope'
        collection={dsLongCollection}
        loadChildren={async (): Promise<Scope[]> => [
          { kind: 'application', uid: 'checkout', name: 'checkout-api' },
        ]}
        defaultValue={['eu1', 'checkout']}
        data-testid='filter-cascade-picked'
      >
        <DSFilterCascade.FilterCascadeTrigger />
        <DSFilterCascade.FilterCascadeContent />
      </DS.FilterCascade>
    </div>
  </DS.VStack>
);

/** The deployment itself, picked through «Deployment level». */
export const ParentPicked: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: ParentPicked (from components/FilterCascade/FilterCascade.stories.tsx) */}
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <DS.FilterCascade
        label='Scope'
        collection={dsScopes}
        loadChildren={loadApplications}
        parentLabel='Deployment level'
        defaultValue={['staging-us']}
        data-testid='filter-cascade-parent'
      >
        <DSFilterCascade.FilterCascadeTrigger />
        <ScopeMenu withToggle={false} />
      </DS.FilterCascade>
    </div>
  </DS.VStack>
);

/** A level that fails to load offers a retry, under its parent row. */
export const LoadError: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: LoadError (from components/FilterCascade/FilterCascade.stories.tsx) */}
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <DS.FilterCascade
        label='Scope'
        collection={dsScopes}
        loadChildren={() => Promise.reject(new Error('Unavailable'))}
        parentLabel='Deployment level'
        data-testid='filter-cascade-error'
      >
        <DSFilterCascade.FilterCascadeTrigger />
        <ScopeMenu withToggle={false} />
      </DS.FilterCascade>
    </div>
  </DS.VStack>
);

export const Disabled: Story = () => (
  <DS.VStack gap={32}>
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
    {/* DS: Disabled (from components/FilterCascade/FilterCascade.stories.tsx) */}
    <div data-testid='ds'>
      <p className={caption}>DS</p>
      <DS.FilterCascade
        label='Region'
        collection={dsRegions}
        defaultValue={['eu', 'fra']}
        disabled
        data-testid='filter-cascade-disabled'
      >
        <DSFilterCascade.FilterCascadeTrigger />
        <DSFilterCascade.FilterCascadeContent />
      </DS.FilterCascade>
    </div>
  </DS.VStack>
);
