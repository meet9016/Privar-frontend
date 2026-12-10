import React from 'react'
import { CKEditor } from '@ckeditor/ckeditor5-react'
import {
  ClassicEditor,
  Essentials,
  Paragraph,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading,
  Link,
  List,
  BlockQuote,
  Alignment,
  Undo
} from 'ckeditor5'
import 'ckeditor5/ckeditor5.css'

const DEFAULT_TOOLBAR = [
  'undo',
  'redo',
  '|',
  'heading',
  '|',
  'bold',
  'italic',
  'underline',
  'strikethrough',
  '|',
  'link',
  'bulletedList',
  'numberedList',
  'blockQuote',
  '|',
  'alignment'
]

export default function CKEditorField({
  label,
  required = false,
  value = '',
  onChange,
  placeholder = 'Enter description...',
  disabled = false,
  error = '',
  minHeight = '180px',
  className = ''
}) {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label className="block text-sm font-semibold text-text-secondary mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div
        className={`ck-editor-theme-wrapper rounded-xl border transition-all overflow-hidden ${error
          ? 'border-red-500 focus-within:border-red-500'
          : 'border-border focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10'
          } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
        style={{ '--ck-editor-min-height': minHeight }}
      >
        <CKEditor
          editor={ClassicEditor}
          disabled={disabled}
          data={value || ''}
          config={{
            licenseKey: 'GPL',
            plugins: [
              Essentials,
              Paragraph,
              Bold,
              Italic,
              Underline,
              Strikethrough,
              Heading,
              Link,
              List,
              BlockQuote,
              Alignment,
              Undo
            ],
            toolbar: DEFAULT_TOOLBAR,
            placeholder
          }}
          onChange={(_event, editor) => {
            if (onChange) {
              onChange(editor.getData())
            }
          }}
        />
      </div>

      {error && (
        <p className="text-xs text-red-500 font-medium mt-1">{error}</p>
      )}
    </div>
  )
}
