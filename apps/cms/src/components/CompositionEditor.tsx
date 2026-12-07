"use client";

import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

import dynamic from "next/dynamic";
import { useField, useTheme } from "@payloadcms/ui";
import type { TextareaFieldClientProps } from "payload";

import { Composition } from "./Composition";
import styles from "./ProposalEditor.module.css";

const MarkdownEditor = dynamic(() => import("@uiw/react-md-editor"), {
  ssr: false,
  loading: () => <p role="status">Загружаем редактор…</p>,
});

const components = {
  preview: (source: string) => <Composition markdown={source} />,
};

export function CompositionEditor({ path, field, readOnly }: TextareaFieldClientProps) {
  const { value, setValue, disabled, showError, errorMessage } = useField<string | null>({ path });
  const { theme } = useTheme();
  const id = `field-${path}`;
  return (
    <div className={styles.editor} data-color-mode={theme}>
      <label htmlFor={id}>Текст состава на сайте</label>
      <MarkdownEditor
        value={value ?? ""}
        onChange={(source) => setValue(source ?? "")}
        components={components}
        preview="edit"
        readOnly={disabled || readOnly}
        defaultTabEnable
        height={280}
        textareaProps={{
          id,
          maxLength: field.maxLength,
          "aria-invalid": showError,
          "aria-describedby": `${id}-description`,
        }}
      />
      <p className={styles.notice} id={`${id}-description`}>
        Пустое поле показывает исходный состав комплекта.
      </p>
      {showError && <p role="alert">{errorMessage}</p>}
    </div>
  );
}
