// The DS AppShell, re-exported: a grid frame (header, rail, remote, aside), the ambient layer and
// the boot animation (reveal / expandFrom), with no Ark and no behaviors primitive to sit on, so
// the twin is the same code (1:1 by construction). Its stories compose the lab twins: the lab
// story-content, NavRail, RemoteShell, Chat, WallyAssistant and the rest.
export {
  AppShell,
  AppShellAside,
  type AppShellAsideProps,
  type AppShellExpandFrom,
  AppShellHeader,
  type AppShellHeaderProps,
  type AppShellProps,
  AppShellRail,
  type AppShellRailProps,
  AppShellRemote,
  type AppShellRemoteProps,
} from '../../../components/AppShell';
