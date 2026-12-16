import { useEffect, useId } from 'react'
import { Markdown } from '@tiptap/markdown'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Heading2, Italic, List, ListOrdered, Redo2, Undo2 } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { IconButton } from '@/shared/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'
import { serviceLimits } from './service-store'

const extensions = [
  StarterKit.configure({
    blockquote: false, code: false, codeBlock: false, horizontalRule: false,
    link: false, strike: false, underline: false,
    heading: { levels: [2, 3, 4] },
  }),
  Markdown.configure({ markedOptions: { breaks: true } }),
]

const prose = 'wrap-break-word [&_p+p]:mt-2 [&_h2]:mt-4 [&_h2]:text-h4 [&_h3]:mt-3 [&_h3]:text-h5 [&_h4]:mt-3 [&_h4]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-0.5'

export function ServiceDescription({ value, onChange, disabled }: {
  value: string; onChange: (value: string) => void; disabled: boolean
}) {
  const label = useId()
  const hint = useId()
  const error = useId()
  const overLimit = value.length > serviceLimits.description
  const editor = useEditor({
    extensions,
    content: value,
    contentType: 'markdown',
    editable: !disabled,
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-labelledby': label,
        'aria-describedby': overLimit ? hint + ' ' + error : hint,
        'aria-multiline': 'true',
        'aria-invalid': String(overLimit),
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getMarkdown()),
  })
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold'),
      italic: editor?.isActive('italic'),
      heading: editor?.isActive('heading', { level: 2 }),
      bullet: editor?.isActive('bulletList'),
      ordered: editor?.isActive('orderedList'),
      empty: editor?.isEmpty,
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
    }),
  })

  useEffect(() => { editor?.setEditable(!disabled, false) }, [disabled, editor])

  const tools = [
    { label: 'Desfazer', icon: Undo2, unavailable: !active?.undo, run: () => editor?.chain().focus().undo().run() },
    { label: 'Refazer', icon: Redo2, unavailable: !active?.redo, run: () => editor?.chain().focus().redo().run() },
    { label: 'Negrito', icon: Bold, selected: active?.bold, run: () => editor?.chain().focus().toggleBold().run() },
    { label: 'Itálico', icon: Italic, selected: active?.italic, run: () => editor?.chain().focus().toggleItalic().run() },
    { label: 'Subtítulo', icon: Heading2, selected: active?.heading, run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'Lista com marcadores', icon: List, selected: active?.bullet, run: () => editor?.chain().focus().toggleBulletList().run() },
    { label: 'Lista numerada', icon: ListOrdered, selected: active?.ordered, run: () => editor?.chain().focus().toggleOrderedList().run() },
  ]

  return <div className="grid min-w-0 gap-2">
    <div className="flex items-baseline justify-between gap-2">
      <span id={label} className="text-label font-semibold">Descrição</span>
      <span className={cn('text-caption tabular-nums text-muted-foreground', overLimit && 'font-semibold text-destructive-text')}>
        {value.length} / {serviceLimits.description}
      </span>
    </div>
    <div className={cn('min-w-0 rounded-control border border-input bg-input-surface', overLimit && 'border-destructive-text')}>
      <div role="group" aria-label="Formatação da descrição" className="flex flex-wrap items-center rounded-t-control border-b border-border bg-muted/65 px-1 py-0.5 sm:gap-0.5">
        {tools.map(({ label, icon: Icon, selected, unavailable, run }) =>
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <IconButton label={label} onMouseDown={(event) => event.preventDefault()}
                disabled={disabled || !editor || unavailable} onClick={run} aria-pressed={unavailable === undefined ? Boolean(selected) : undefined}
                className="size-10 min-w-10 aria-pressed:bg-control-selected aria-pressed:text-control-selected-foreground sm:size-11 sm:min-w-11">
                <Icon aria-hidden="true" />
              </IconButton>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>,
        )}
      </div>
      <div className="relative">
        {active?.empty && <span aria-hidden="true" className="pointer-events-none absolute start-3 top-3 pe-3 text-muted-foreground">
          O que está incluído no serviço?
        </span>}
        <EditorContent editor={editor} className={cn(prose, 'text-body [&_.tiptap]:min-h-36 [&_.tiptap]:rounded-b-control [&_.tiptap]:px-3 [&_.tiptap]:py-3 [&_.tiptap:focus-visible]:outline-offset-2')} />
      </div>
    </div>
    <p id={hint} className="text-body-sm text-muted-foreground">Explique como funciona o atendimento e o que o serviço inclui.</p>
    {overLimit && <p id={error} role="alert" className="text-body-sm text-destructive-text">Reduza a descrição para salvar o serviço.</p>}
  </div>
}

export function ServiceDescriptionPreview({ value }: { value: string }) {
  const editor = useEditor({ extensions, content: value, contentType: 'markdown', editable: false }, [value])
  return <EditorContent editor={editor} className={prose} />
}
