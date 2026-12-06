/** The draft as it was before the last rewrite, for Undo; null when there is nothing to undo. */
export type OriginalDraft = string | null

declare module 'claude-code' {
  interface PluginState {
    'prompt-master': {
      /** True while a rewrite request is in flight. */
      isBusy: boolean
      original: OriginalDraft
    }
  }
}
