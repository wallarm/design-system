---
examples: [Landscape, WithFileUpload, Controlled]
---

## About

ImageCropper lets the user choose which part of a picture to keep. The picture moves and zooms inside a fixed frame, and the result is saved at an exact pixel size: an avatar, a logo, a cover.

The frame takes its proportions from `outputSize`. Everything runs in the browser. The component gives you the cropped image as a file-like `Blob` and you upload it. The zoom slider, the file picker and the Save button are your own `Slider`, `FileUpload` and `Button`, wired through `ImageCropperContext`.

| Option | What it gives |
| --- | --- |
| `outputSize` | The exact width and height of the saved image, and the shape of the frame |
| `minZoom`, `maxZoom` | How far the picture can be zoomed: from 1 (fills the frame) to 5 by default |
| `zoom`, `onZoomChange` | Zoom held by your own state |
| A width class on `ImageCropperViewport` | The size of the preview on screen, 240px by default |
| `getCroppedImage({ type, quality })` | PNG by default, or JPEG or WebP |

## Anatomy

| Element | Description |
| --- | --- |
| `ImageCropperViewport` | Required. The visible frame. Set its width and corner rounding here. |
| `ImageCropperImage` | Required. The picture to crop, from a URL or a picked file. |
| `ImageCropperSelection` | Required. The part that takes the mouse, touch and keyboard. |
| `ImageCropperGrid` | Optional. A rule-of-thirds guide over the picture. |
| `ImageCropperContext` | Optional. Hands you the zoom, reset and export functions for your own controls. |

## Best practices

- Do: Use when a picture has to fit a fixed shape and size: a profile photo, a company logo.
- Do: Round the preview the way the picture will be shown, so the user frames it for the real shape.
- Do: Add a `Slider` for zoom next to the frame. Zooming by wheel or pinch alone is hard to discover.
- Do: Disable Save and the slider until the picture is ready (`api.ready`).
- Do: Show a text message when the picture cannot be opened or exported, and offer another file.
- Don't: Use to pick the file. Use `FileUpload` instead, and pass its file to the cropper.
- Don't: Use to show a finished profile photo. Use `Avatar` instead.
- Don't: Expect a round file from a round preview. The rounding is only on screen: the saved image is a rectangle.
- Don't: Scale the cropper with a CSS transform on a parent. Size it with a width class on the viewport.

## Accessibility

ImageCropper can be used without a mouse: the frame takes focus, and the keys move and zoom the picture.

### Keyboard

| Key | What it does |
| --- | --- |
| [[Tab]] | Moves focus to the frame |
| [[←]] [[↑]] [[↓]] [[→]] | Move the picture inside the frame |
| [[Shift]] with an arrow | Moves in larger steps |
| [[+]] [[-]] | Zoom in and out |

### Focus

- Keyboard focus draws a 3px ring inside the frame. A click or a touch on the picture also moves focus to it.
- While the picture is loading the frame cannot be focused.

### Screen readers

- The frame is announced as a slider named "Position image". Its value is read as text: the position in pixels and the zoom in percent.
- The keys are read out as a hint on the frame.
- The cropper is marked busy until the picture is ready. The grid is hidden.
- The picture has an empty `alt` unless you set one.

### Your part

- Do: Give the zoom `Slider` thumb an `aria-label`: "Zoom image".
- Do: Set `aria-label` on `ImageCropperSelection` when "Position image" is not specific enough.
- Do: Announce a failed load or export in text, not by an empty frame.
- Don't: Make dragging the only way to save a good crop. Keep the zoom slider and a Reset button beside the frame.

## Related

- `FileUpload`: picks the picture and checks its type and size.
- `Slider`: the zoom control beside the frame.
- `Avatar`: shows the saved photo, and can open the file picker on click.
