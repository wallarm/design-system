# Form feedback motion

New error messages, uploaded file rows and status icons enter with an opacity-only
`duration-fade` transition from `starting:opacity-0`. They leave immediately:
there is no exit retention or height animation. Alert nodes keep their existing
conditional mount policy so newly rendered errors are announced.

Inline edit preview values also transition their loading opacity. Password rule
icons fade when replaced and rule colours transition together. The completion
tooltip and a completed markdown code block's copy actions use the same entry fade.

The date range clear control and cropper image transition opacity while staying
mounted. Hidden elements are inert and do not receive pointer events; the clear
button also remains disabled until a value exists. Calendar range fills update
immediately without a per-cell colour transition.

All these local feedback transitions are disabled under reduced motion. Settled
layout, colour and opacity are unchanged. Browser measurements should cover an
invalid field, a saved inline edit and a password rule changing in both directions.
