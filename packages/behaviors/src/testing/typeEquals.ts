/** `true` only when A and B are the same type (optional ≠ `| undefined`, `any` ≠ anything else). */
export type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;

/**
 * `true` when a `From` fits where a `To` is expected: `const no: Assignable<{ multiple: true;
 * defaultValue: 'a' }, TreeRootProps> = false` states a rejected prop combination without
 * a suppression comment.
 */
export type Assignable<From, To> = [From] extends [To] ? true : false;

/**
 * `true` when `T` has the key `K`: `const gone: HasKey<TabsProps, 'lazyMount'> = false`. On a union,
 * `true` when any member has it (`keyof` alone sees only the keys every member shares).
 */
export type HasKey<T, K extends PropertyKey> = true extends (
  T extends unknown
    ? K extends keyof T
      ? true
      : false
    : never
)
  ? true
  : false;
