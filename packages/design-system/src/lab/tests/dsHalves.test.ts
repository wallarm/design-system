// Gate: every lab comparison story shows its DS half as the DS story's own tree (DS.*), written by
// scripts/lab-ds-halves.ts. A marked half that no longer matches its DS story fails here: rerun
// `tsx scripts/lab-ds-halves.ts --write <file>`. NOT_CONVERTED shrinks to nothing as the lab
// files are converted; a converted file must leave it.

import { describe, expect, it } from '@rstest/core';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { checkFile, labStoryFiles } from '../../../scripts/lab-ds-halves';
import { DS_HALF_SUBSTITUTIONS } from './dsHalvesExemptions';

const LAB = resolve(__dirname, '..');

/** A DS story rendered as a component, the old `ark` half, a DS stories import, `withDs`. */
const LEFTOVER = /\b(?:Ark|Ds|Cascade)\.[A-Z]|data-testid='ark'|from '[^']*\.stories'|\bwithDs\(/;

/** Lab stories files not converted yet, from src/lab. */
const NOT_CONVERTED = new Set([
  'components/Accordion/Accordion.stories.tsx',
  'components/AgentAvatar/AgentAvatar.stories.tsx',
  'components/AgentGlyph/AgentGlyph.stories.tsx',
  'components/AgentLookBuilder/AgentLookBuilder.stories.tsx',
  'components/Alert/Alert.stories.tsx',
  'components/AnimatedBackground/AnimatedBackground.stories.tsx',
  'components/ApprovalCard/ApprovalCard.stories.tsx',
  'components/AppShell/AppShell.stories.tsx',
  'components/AssistantMessage/AssistantMessage.stories.tsx',
  'components/Attribute/Attribute.stories.tsx',
  'components/Avatar/Avatar.stories.tsx',
  'components/Badge/Badge.stories.tsx',
  'components/Banner/Banner.stories.tsx',
  'components/Breadcrumbs/Breadcrumbs.stories.tsx',
  'components/Button/Button.stories.tsx',
  'components/Calendar/Calendar.stories.tsx',
  'components/Card/Card.stories.tsx',
  'components/ChainOfThought/ChainOfThought.stories.tsx',
  'components/Chat/Chat.stories.tsx',
  'components/ChatInput/ChatInput.stories.tsx',
  'components/ChatPermissions/ChatPermissions.stories.tsx',
  'components/Checkbox/Checkbox.stories.tsx',
  'components/Code/Code.stories.tsx',
  'components/CodeEditor/CodeEditor.stories.tsx',
  'components/CodeSnippet/CodeSnippet.stories.tsx',
  'components/CodeSnippet/InlineCodeSnippet.stories.tsx',
  'components/Command/Command.stories.tsx',
  'components/Conversation/Conversation.stories.tsx',
  'components/Copyable/Copyable.stories.tsx',
  'components/Country/Country.stories.tsx',
  'components/DateInput/DateInput.stories.tsx',
  'components/DateRangeInput/DateRangeInput.stories.tsx',
  'components/Dialog/Dialog.stories.tsx',
  'components/Drawer/Drawer.stories.tsx',
  'components/DropdownMenu/DropdownMenu.stories.tsx',
  'components/EmptyState/EmptyState.stories.tsx',
  'components/Field/Field.stories.tsx',
  'components/FileUpload/FileUpload.stories.tsx',
  'components/FilterCascade/FilterCascade.stories.tsx',
  'components/FilterDropdown/FilterDropdown.stories.tsx',
  'components/FilterInput/stories/FilterInput.stories.tsx',
  'components/FilterInput/stories/FilterInputChip.stories.tsx',
  'components/FilterInput/stories/FilterInputComposition.stories.tsx',
  'components/FilterInput/stories/FilterInputFieldMenu.stories.tsx',
  'components/FilterInput/stories/FilterInputOperatorMenu.stories.tsx',
  'components/Flex/Flex.stories.tsx',
  'components/FormatDateTime/FormatDateTime.stories.tsx',
  'components/FormatDuration/FormatDuration.stories.tsx',
  'components/FormatNumber/FormatNumber.stories.tsx',
  'components/Heading/Heading.stories.tsx',
  'components/HoverCard/HoverCard.stories.tsx',
  'components/HttpMethod/HttpMethod.stories.tsx',
  'components/ImageCropper/ImageCropper.stories.tsx',
  'components/Indicator/Indicator.stories.tsx',
  'components/InlineEdit/InlineEdit.stories.tsx',
  'components/Input/Input.stories.tsx',
  'components/InputGroup/InputGroup.stories.tsx',
  'components/InputOTP/OTPInput.stories.tsx',
  'components/Ip/Ip.stories.tsx',
  'components/Kbd/Kbd.stories.tsx',
  'components/Link/Link.stories.tsx',
  'components/List/List.stories.tsx',
  'components/Listbox/Listbox.stories.tsx',
  'components/Loader/Loader.stories.tsx',
  'components/Logo/Logo.stories.tsx',
  'components/MessageActions/MessageActions.stories.tsx',
  'components/NavRail/NavRail.stories.tsx',
  'components/NotificationCenter/NotificationCenter.stories.tsx',
  'components/NumberInput/NumberInput.stories.tsx',
  'components/NumericBadge/NumericBadge.stories.tsx',
  'components/OverflowList/OverflowList.stories.tsx',
  'components/OverflowTooltip/OverflowTooltip.stories.tsx',
  'components/Overlay/Overlay.stories.tsx',
  'components/Page/Page.stories.tsx',
  'components/Pagination/Pagination.stories.tsx',
  'components/ParameterPath/ParameterPath.stories.tsx',
  'components/PasswordComplexity/PasswordComplexity.stories.tsx',
  'components/PasswordInput/PasswordInput.stories.tsx',
  'components/Popover/Popover.stories.tsx',
  'components/Progress/Progress.stories.tsx',
  'components/Radio/RadioGroup.stories.tsx',
  'components/RemoteShell/RemoteShell.stories.tsx',
  'components/Resizable/Resizable.stories.tsx',
  'components/ResponseCode/ResponseCode.stories.tsx',
  'components/ScrollArea/ScrollArea.stories.tsx',
  'components/SearchInput/SearchInput.stories.tsx',
  'components/SegmentedControl/SegmentedControl.stories.tsx',
  'components/SegmentedTabs/SegmentedTabs.stories.tsx',
  'components/Select/Select.stories.tsx',
  'components/Selection/Selection.stories.tsx',
  'components/Separator/Separator.stories.tsx',
  'components/Skeleton/Skeleton.stories.tsx',
  'components/Slider/Slider.stories.tsx',
  'components/SplashScreen/SplashScreen.stories.tsx',
  'components/SplitButton/SplitButton.stories.tsx',
  'components/Stack/Stack.stories.tsx',
  'components/Stepper/Stepper.stories.tsx',
  'components/Switch/Switch.stories.tsx',
  'components/TableOfContents/TableOfContents.stories.tsx',
  'components/Tabs/Tabs.stories.tsx',
  'components/Tag/Tag.stories.tsx',
  'components/Text/Text.stories.tsx',
  'components/Textarea/Textarea.stories.tsx',
  'components/TimeInput/TimeInput.stories.tsx',
  'components/Timeline/Timeline.stories.tsx',
  'components/Toast/Toast.stories.tsx',
  'components/ToggleButton/ToggleButton.stories.tsx',
  'components/Tooltip/Tooltip.stories.tsx',
  'components/Tour/Tour.stories.tsx',
  'components/Tree/Tree.stories.tsx',
  'components/TreeView/TreeView.stories.tsx',
  'components/UserMessage/UserMessage.stories.tsx',
  'components/UtilityPage/UtilityPage.stories.tsx',
  'components/WallyAssistant/WallyAssistant.stories.tsx',
  'components/WallyIcon/WallyIcon.stories.tsx',
  'components/WallySkeleton/WallySkeleton.stories.tsx',
]);

const files = labStoryFiles().map(file => ({ file, key: relative(LAB, file) }));

describe('lab DS halves', () => {
  it('finds the lab stories', () => {
    expect(files.length).toBeGreaterThanOrEqual(300);
  });

  it('every DS_HALF_SUBSTITUTIONS key names a lab stories file', () => {
    const keys = new Set(files.map(({ key }) => key));
    expect(
      Object.keys(DS_HALF_SUBSTITUTIONS).filter(key => !keys.has(`components/${key}`)),
    ).toEqual([]);
  });

  it('every marked DS half matches its DS story', () => {
    expect(files.flatMap(({ file }) => checkFile(file))).toEqual([]);
  }, 60_000);

  it('a converted file renders no DS story and NOT_CONVERTED lists only what is left', () => {
    const left = files.filter(({ file }) => LEFTOVER.test(readFileSync(file, 'utf8')));
    expect(left.map(({ key }) => key).filter(key => !NOT_CONVERTED.has(key))).toEqual([]);
    const keys = new Set(left.map(({ key }) => key));
    expect([...NOT_CONVERTED].filter(key => !keys.has(key))).toEqual([]);
  });
});
