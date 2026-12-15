# Butino interaction review

The review used four perspectives: product design, animation, first-time use and accessibility, and independent critique. The decision was to prioritize a quick response and a clear outcome over a larger number of animations.

| Moment | Rule | Implementation |
| --- | --- | --- |
| Press | Give immediate feedback without moving the hit target. | The console button surface changes color on contact. Only its inner face depresses by 1 px; the outside stays put. Plain calendar cells remain flat. |
| Navigation | Explain where content went without trapping keyboard focus. | The existing pager transitions remain. Hidden web panes are inert; accessibility visibility remains platform-aware. |
| Commit | Confirm success after the operation, not after the tap. | Countdown saves and deletes announce success after local storage acknowledges the change. A failed write keeps the draft and shows a retryable error. |
| Set a date | Keep the chosen value visible when controls close. | The date summary offers Change. After a keyboard selection, focus returns to that summary. |
| Run a timer | Keep the running state recognizable without constant movement. | A short ring cue settles to a steady state; the Start/Pause icon changes immediately. Digits do not animate as time passes. |
| Errors and progress | Match the interruption to the importance. | Validation stays close to the input; ordinary account notices use status feedback and failures use an alert. The existing destructive confirmation remains intentional. |
| Reduced motion | Keep meaning independent of movement. | Press and toggle state remains available through color, text, and accessibility state. New press displacement and reveals are omitted. |

We chose not to add a full-screen success animation for routine saves, a continuous idle pulse, or a second toast on top of the new visible status. The global task Undo only restores tasks and is deliberately not reused for countdown deletion.

References: [Apple Human Interface Guidelines: Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback), [Apple Human Interface Guidelines: Motion](https://developer.apple.com/design/human-interface-guidelines/motion), [W3C: Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions).

Regression checks cover stationary hit targets, immediate tint with and without reduced motion, keyboard focus and inactive tabs, countdown time/calendar selection, storage errors and retry, task completion, Pomodoro continuity, and the settings switch.
