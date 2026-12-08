# Lab SplashScreen — API sketch

DS `SplashScreen` with the lab Progress for its indeterminate bar. The phases (`useSplashPhase`),
the content measuring (`useContentHeight`), `getContainerStyle` and the classes are the DS ones,
imported (none of them reach Ark); the DS component reached Ark only through its `Progress`. The
bar is the lab Progress on the behaviors `progress` primitive, which keeps the DS markup:
`role=progressbar` named "loading...", no `aria-valuenow` or `aria-valuetext`.

## Sketch

```tsx
<SplashScreen visible={booting} shrinkTarget={{ width: 480, borderRadius: 12 }}>
  <SignInCard />
</SplashScreen>
```

## Props

The DS `SplashScreenProps`, unchanged (`Equals` pinned in the test): `visible` (`true`),
`shrinkTarget`, `onPhaseChange`, `children`, every `div` attribute and `ref` on the root.

## Migration from `components/SplashScreen`

None. The bar's range now draws the indeterminate sweep from lab classes on the global keyframes
(see `../Progress/API.md`); look parity at boot pins the rest.
