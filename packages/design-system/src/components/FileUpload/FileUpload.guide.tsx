// Do / Don't instances for the docs site (FileUpload.guide.md). Not stories and not published.
import { Field, FieldDescription, FieldLabel } from '../Field';
import { FileUpload } from './FileUpload';
import { FileUploadError } from './FileUploadError';
import { FileUploadTrigger } from './FileUploadTrigger';

export const LimitsUpFront = () => (
  <Field>
    <FieldLabel>WASM module</FieldLabel>
    <FieldDescription>A .wasm file, up to 32 MB</FieldDescription>
    <FileUpload accept='.wasm' maxFileSize={32 * 1024 * 1024}>
      <FileUploadTrigger />
      <FileUploadError />
    </FileUpload>
  </Field>
);

export const LimitsHidden = () => (
  <Field>
    <FieldLabel>WASM module</FieldLabel>
    <FileUpload accept='.wasm' maxFileSize={32 * 1024 * 1024}>
      <FileUploadTrigger />
      <FileUploadError />
    </FileUpload>
  </Field>
);
