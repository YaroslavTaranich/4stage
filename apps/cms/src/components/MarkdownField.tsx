"use client";

import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

import dynamic from "next/dynamic";
import {
  FieldDescription, FieldLabel, useField, useTheme,
} from "@payloadcms/ui";
import type { TextareaFieldClientProps, Validate } from "payload";
import { useCallback } from "react";

import { Composition } from "./Composition";
import styles from "./ProposalEditor.module.css";

const MarkdownEditor = dynamic(() => import("@uiw/react-md-editor"), {
  ssr: false,
  loading: () => <p role="status">Загружаем редактор…</p>,
});

const components = {
  preview: (source: string) => <Composition markdown={source} />,
};

export function MarkdownField({
  path: pathFromProps, field, readOnly, validate,
}: TextareaFieldClientProps) {
  const {
    admin, label, localized, maxLength, minLength, name, required,
  } = field;
  const validateValue = useCallback<Validate>(
    (value, options) => validate?.(value, {
      ...options, type: "textarea", name, maxLength, minLength, required,
    }) ?? true,
    [maxLength, minLength, name, required, validate],
  );
  const {
    value, setValue, disabled, showError, errorMessage, path,
  } = useField<string | null>({ potentiallyStalePath: pathFromProps, validate: validateValue });
  const { theme } = useTheme();
  const id = `field-${path.replace(/\./g, "__")}`;
  const descriptionId = admin?.description ? `${id}-description` : undefined;
  const isReadOnly = disabled || readOnly;

  return (
    <div className={styles.editor} data-color-mode={theme}>
      <FieldLabel
        htmlFor={id}
        label={label}
        localized={localized}
        path={path}
        required={required}
      />
      <MarkdownEditor
        value={value ?? ""}
        onChange={(source) => { if (!isReadOnly) setValue(source ?? ""); }}
        components={components}
        preview="edit"
        readOnly={isReadOnly}
        defaultTabEnable
        height={280}
        textareaProps={{
          id,
          maxLength,
          "aria-invalid": showError,
          "aria-describedby": descriptionId,
        }}
      />
      {descriptionId && (
        <div id={descriptionId}>
          <FieldDescription description={admin?.description} path={path} />
        </div>
      )}
      {showError && <p role="alert">{errorMessage}</p>}
    </div>
  );
}
