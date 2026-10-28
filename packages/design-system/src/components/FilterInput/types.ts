import type { ReactNode } from 'react';

import type { BadgeColor } from '../Badge';

/**
 * FilterInput Chip Variant Types
 */
export type FilterInputChipVariant = 'chip' | 'and' | 'or' | '(' | ')';

/**
 * FilterInput Chip Data Interface
 */
/** Which segment of a chip has an error: attribute or value (true = whole chip) */
export type ChipErrorSegment = boolean | 'attribute' | 'value';

/**
 * Shared signature of the upsertCondition callback owned by useFilterInputExpression.
 * Re-declared in several option interfaces — exported here to keep the source of
 * truth single-rooted (changes to the signature reach all consumers).
 */
export type UpsertCondition = (
  field: FieldMetadata,
  operator: FilterOperator | undefined,
  val: string | number | boolean | null | Array<string | number | boolean>,
  editingChipId?: string | null,
  atIndex?: number,
  error?: ChipErrorSegment,
  dateOrigin?: 'relative' | 'absolute',
  /** When 1, write the paired (second) triplet onto the target condition instead
   *  of replacing the base triplet. Defaults to 0 (base triplet). */
  side?: 0 | 1,
) => void;

export interface FilterInputChipData {
  id: string;
  variant: FilterInputChipVariant;
  attribute?: string;
  /**
   * Description shown as a dark tooltip on the chip's attribute segment; absent →
   * no tooltip. Recall counterpart of the field-menu popover (AS-1060).
   */
  attributeDescription?: string;
  operator?: string;
  value?: string;
  error?: ChipErrorSegment;
  /** Individual display parts for multi-value chips (avoids comma-split issues) */
  valueParts?: string[];
  /** Separator between valueParts (default: ", ") */
  valueSeparator?: string;
  /** Indices of invalid values in a multi-value chip (e.g. "in" operator) */
  errorValueIndices?: number[];
  /** When true, the chip cannot be edited or removed */
  disabled?: boolean;
  /** Applied value-segment width cap in px (see FieldMetadata.valueMaxWidth). */
  valueMaxWidth?: number;
  /** Caret placement on value inline-edit (see FieldMetadata.caretMode). */
  caretMode?: 'end';
  /** Second paired triplet (display) for two-step fields. */
  pair?: {
    attribute: string;
    operator?: string;
    value?: string;
    error?: ChipErrorSegment;
  };
}

/**
 * Field Type for filter attributes
 */
export type FieldType = 'string' | 'integer' | 'date' | 'float' | 'boolean' | 'enum';

/**
 * Filter Operator Type
 */
export type FilterOperator =
  | '='
  | '!='
  | '>'
  | '<'
  | '>='
  | '<='
  | 'like'
  | 'not_like'
  | 'in'
  | 'not_in'
  | 'is_null'
  | 'is_not_null'
  | 'between';

/**
 * Value option for enum/select fields.
 *
 * A value option is one of two shapes:
 * - a **leaf**: carries a committable `value` (the only thing that reaches the
 *   expression tree / backend);
 * - a **group**: carries `children` and **no** `value` — a purely presentational
 *   node. Top-level groups render as section headers in the value menu; nested
 *   groups render as a submenu trigger row (e.g. an "Attack type" like
 *   `SQL injection` that opens a submenu of concrete leaf sub-types). Selecting
 *   or toggling a group is a bulk shortcut for its descendant leaves; the group
 *   itself is never committed. Nesting is recursive.
 */
export interface FieldValueOption {
  /**
   * The committable value. Present on **leaf** options only. Group options
   * (those with `children`) omit it — they are presentational and never
   * committed; only their descendant leaves reach the expression.
   */
  value?: string | number | boolean;
  label: string;
  badge?: { color: BadgeColor; text: string };
  /**
   * Optional secondary text rendered as a muted line beneath the bold `label`
   * in the value dropdown (e.g. a backend path that explains or disambiguates
   * the option). Display-only — never committed as a filter value. Because the
   * bold `label` need not be unique, this line is what distinguishes rows that
   * share a label (two `request-id` rows with different paths).
   */
  description?: string;
  /**
   * Leading element of the value row, e.g. an agent's `<AgentGlyph size={16} />`.
   * Display-only: the chip still shows the `label` alone.
   */
  icon?: ReactNode;
  /**
   * Nested sub-values. When present, this option is a **group** (no own
   * `value`): a section header at the top level, or a submenu trigger when
   * nested. Recursive — a group's children may themselves be groups. Only the
   * leaves (options without `children`) are committable.
   */
  children?: FieldValueOption[];
  /**
   * Optional section-header label used to bucket top-level value options under
   * a heading in the value menu (parallel to `FieldGroup` for the field menu).
   * An alternative to wrapping options in a top-level group node; ignored for
   * options nested inside a group.
   */
  section?: string;
}

/**
 * Field Metadata Interface
 * Matches backend structure for field definitions
 */
export interface FieldMetadata {
  name: string;
  label: string;
  type: FieldType;
  description?: string;
  /**
   * Monospace example block shown under the description in the field-menu popover,
   * for non-obvious value formats (wildcards, ranges, IDs). Multi-line via `\n` (AS-1060).
   */
  example?: string;
  operators?: FilterOperator[];
  default?: string | number | boolean;
  values?: FieldValueOption[];
  /**
   * Shorthand for simple string values (e.g. `["GET", "POST", "PUT"]`).
   * Automatically converted to `FieldValueOption[]` where `value === label`.
   * Empty array `[]` means freeform input — no dropdown, user types any value.
   */
  options?: string[];
  /**
   * When `false`, `values`/`options` are suggestions rather than an exhaustive
   * allowlist: the dropdown still offers them, but any typed value commits
   * without an allowlist error. Data-type validation (`isValueOfType`) still
   * applies. Defaults to `true` (options are a strict allowlist).
   */
  strictValues?: boolean;
  /**
   * Optional callback to compute value suggestions dynamically from the current
   * input text. When provided, takes precedence over `values` and `options`.
   * The returned list is still post-filtered by `filterAndSort`, so prefix/includes
   * matching still applies — return items that contain the input text.
   *
   * The optional `context.selectedValues` carries any values already committed
   * to the chip (in single- or multi-select form) so the helper can include
   * them in its output with their canonical presentation (e.g. a badge color)
   * even when they fall outside the current input-driven suggestions.
   */
  getSuggestions?: (
    inputText: string,
    context?: { selectedValues?: Array<string | number | boolean> },
  ) => FieldValueOption[];
  /**
   * Optional freeform-value validator. When provided, it runs in place of the
   * static-allowlist check — return `true` to mark the value invalid. Useful
   * for fields that accept arbitrary input but still have format rules
   * (e.g. HTTP status code must be 3 chars, first digit in [1..5]).
   */
  validate?: (value: string | number | boolean) => boolean;
  /**
   * Optional per-character input filter. When the user is entering a value
   * for this field (building or inline-editing the value segment), any
   * character for which this returns `false` is stripped from the input
   * on change. Separators that the filter should preserve (comma, space)
   * are allowed through unconditionally.
   */
  acceptChar?: (char: string) => boolean;
  /**
   * Optional value normalizer. Runs on commit (after Enter / blur) before
   * `validate`, so consumers can auto-complete partial input — e.g. a status
   * code helper can turn "2" into "2XX" or "22" into "22X". Multi-select
   * commits apply this per token.
   */
  normalize?: (value: string | number | boolean) => string | number | boolean;
  /**
   * Optional backend-value transformer. The UI stores whatever
   * `normalize` produced (e.g. `"2XX"`), but some backends want a
   * stripped form (e.g. `"2"`). Pass the expression tree through
   * `applyFieldValueTransforms(expr, fields)` — or a string through
   * `serializeExpression(expr, fields)` — to apply this hook when
   * emitting the query. Display in the chip is unaffected.
   */
  serializeValue?: (value: string | number | boolean) => string | number | boolean;
  /**
   * When set, this field is a two-step paired field: the chip holds a second
   * attribute/operator/value triplet. The paired segment is a full field
   * definition (label, type, operators, values, validate, …). Nesting is one
   * level only — a pairedField's own `pairedField` is ignored.
   */
  pairedField?: FieldMetadata;
  /**
   * When `true`, this field is omitted from the field-selection menu but stays
   * fully functional everywhere else: an existing chip referencing it still
   * resolves its label, operators, and value options. Use for fields that a
   * consumer applies programmatically (e.g. a deep-link redirect) yet does not
   * want users to pick manually.
   */
  hidden?: boolean;
  /**
   * When `true`, this field's value options are still loading (e.g. fetched
   * on demand). The value dropdown shows a loading indicator instead of the
   * option list until it flips back to `false`. Consumer-owned and reactive —
   * set it while an async options fetch is in flight.
   */
  loadingOptions?: boolean;
  /**
   * Replaces the value dropdown's default "No results" text when this field has
   * no options to show. For a field whose options are fetched per some scope,
   * an empty list means something more specific than "nothing matched" — e.g.
   * "No values recorded in this period" for a time-scoped list. Consumer-owned:
   * set it only while the emptiness is the meaningful kind (a failed fetch
   * should keep the default).
   */
  emptyOptionsLabel?: string;
  /**
   * Caps the applied value segment at this width in px: a longer value truncates
   * with a trailing ellipsis while the full value is preserved for matching. When
   * set, the chip's default max-width is lifted so it grows to fit the wider value.
   * Omit to keep the chip's default cap. (AS-1064: long parameter-path expressions.)
   */
  valueMaxWidth?: number;
  /**
   * `'end'` places the caret at the end of the value on inline-edit (natural for
   * long values); omit to select the whole value so typing replaces it. (AS-1064)
   */
  caretMode?: 'end';
}

/**
 * A labeled group of filter fields for the field-selection menu, referenced by
 * field `name`. Passed to `FilterInput` via the optional `fieldGroups` prop.
 * Groups render in array order; fields within a group in listed order; fields
 * not referenced by any group fall into a trailing headerless section. Unknown
 * names are ignored; a field listed in multiple groups resolves to its first.
 */
export interface FieldGroup {
  /** Section header text (e.g. "Threat classification"). */
  label: string;
  /** Field names in display order. */
  fields: string[];
}

/**
 * Expression Tree Types
 */

/**
 * Condition Node - Represents a single filter condition
 */
export interface Condition {
  type: 'condition';
  field: string;
  /** Operator may be absent when the chip was committed incomplete (blur during building) */
  operator?: FilterOperator;
  value: string | number | boolean | null | Array<string | number | boolean>;
  /** Per-condition validation error: true = whole chip, 'attribute'/'value' = specific segment */
  error?: ChipErrorSegment;
  /** For date fields: tracks whether the value originated as relative preset or absolute date */
  dateOrigin?: 'relative' | 'absolute';
  /** When true, the condition cannot be edited or removed */
  disabled?: boolean;
  /** Second paired triplet. Present only for fields with `pairedField`. */
  pair?: {
    operator?: FilterOperator;
    value: string | number | boolean | null | Array<string | number | boolean>;
    error?: ChipErrorSegment;
    dateOrigin?: 'relative' | 'absolute';
  };
}

/**
 * Group Node - Represents a grouped expression with AND/OR logic
 */
export interface Group {
  type: 'group';
  operator: 'and' | 'or';
  children: ExprNode[];
}

/**
 * Expression Node - Can be either a Condition or a Group
 */
export type ExprNode = Condition | Group;

/**
 * Autocomplete menu state
 */
export type MenuState = 'closed' | 'field' | 'operator' | 'value';

/**
 * Item in a dropdown menu
 */
export interface FilterInputDropdownItem {
  /** Unique identifier */
  id: string;
  /** Display label */
  label: string;
  /** Value to return on selection */
  value: unknown;
  /** Optional icon to display */
  icon?: ReactNode;
  /** Optional badge with color and text */
  badge?: {
    color: string;
    text: string;
  };
  /** Whether item is disabled */
  disabled?: boolean;
  /** Whether item shows a submenu arrow */
  hasSubmenu?: boolean;
  /** Custom renderer for item content */
  renderContent?: (item: FilterInputDropdownItem) => ReactNode;
}

/**
 * Section in a dropdown menu (group of items)
 */
export interface FilterInputDropdownSection {
  /** Unique identifier */
  id: string;
  /** Optional section title/header */
  title?: string;
  /** Items in this section */
  items: FilterInputDropdownItem[];
  /** Whether to show separator after this section */
  showSeparator?: boolean;
}
